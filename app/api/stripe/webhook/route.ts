
import { randomUUID } from "node:crypto";
import type Stripe from "stripe";

import {
  admin,
  config,
  reply,
  TABLE,
  AMOUNT,
  uuid,
} from "../_shared";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let cfg: ReturnType<typeof config>;

  try {
    cfg = config();
  } catch {
    return reply(
      { error: "Webhook configuration unavailable" },
      503
    );
  }

  // Verify Stripe webhook signature

  let event: Stripe.Event;

  try {
    const body = await req.text();

    const signature =
      req.headers.get("stripe-signature") || "";

    event = cfg.stripe.webhooks.constructEvent(
      body,
      signature,
      cfg.webhookKey
    );
  } catch {
    return reply(
      { error: "Invalid webhook signature" },
      400
    );
  }

  // Verify Stripe environment

  if (event.livemode !== cfg.live) {
    return reply(
      { error: "Wrong Stripe mode" },
      400
    );
  }

  const supportedEvents = [
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded",
    "checkout.session.expired",
  ];

  if (!supportedEvents.includes(event.type)) {
    return reply({ received: true });
  }

  try {
    const session =
      event.data.object as Stripe.Checkout.Session;

    const id = session.metadata?.referral_id;

    if (
      session.metadata?.source !== "calgpt" ||
      !uuid(id)
    ) {
      return reply({ received: true });
    }

    const db = admin();

    // Retrieve existing CalGPT consultation

    const { data: referral, error } = await db
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .single();

    if (error || !referral) {
      throw new Error("Missing referral");
    }

    // Verify Stripe session reference

    if (
      referral.livemode !== cfg.live ||
      session.livemode !== cfg.live ||
      referral.stripe_session_id !== session.id ||
      session.client_reference_id !== id ||
      session.mode !== "payment"
    ) {
      return reply(
        { error: "Session mismatch" },
        409
      );
    }

    // Handle expired checkout

    if (event.type === "checkout.session.expired") {
      const { error: expireError } = await db
        .from(TABLE)
        .update({
          payment_status: "expired",
        })
        .eq("id", id)
        .eq("payment_status", "pending");

      if (expireError) throw expireError;

      return reply({ received: true });
    }

    // Only release confirmed paid consultations

    if (session.payment_status !== "paid") {
      return reply({ received: true });
    }

    // Verify original consultation price and
    // Stripe-authorized promotion code discounts.

    const subtotal = session.amount_subtotal;
    const total = session.amount_total;

    const discount =
      session.total_details?.amount_discount ?? 0;

    const tax =
      session.total_details?.amount_tax ?? 0;

    const shipping =
      session.total_details?.amount_shipping ?? 0;

    if (
      session.currency !== "zar" ||
      subtotal !== AMOUNT ||
      typeof total !== "number" ||
      !Number.isInteger(total) ||
      !Number.isInteger(discount) ||
      discount < 0 ||
      discount >= AMOUNT ||
      total <= 0 ||
      total > AMOUNT ||
      tax !== 0 ||
      shipping !== 0 ||
      total !== AMOUNT - discount
    ) {
      return reply(
        {
          error:
            "Invalid consultation amount or discount",
        },
        409
      );
    }

    // Actual consultation amount paid in Rand

    const amountPaid = total / 100;
    const discountAmount = discount / 100;

    const paymentIntent =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id;

    if (!paymentIntent) {
      throw new Error("Missing payment intent");
    }

    // Verify actual payment received by Stripe

    const verifiedPayment =
      await cfg.stripe.paymentIntents.retrieve(
        paymentIntent
      );

    if (
      verifiedPayment.status !== "succeeded" ||
      verifiedPayment.currency !== "zar" ||
      verifiedPayment.livemode !== cfg.live ||
      verifiedPayment.amount !== total ||
      verifiedPayment.amount_received !== total
    ) {
      return reply(
        { error: "Payment verification failed" },
        409
      );
    }

    if (referral.payment_status === "expired") {
      return reply(
        {
          error:
            "Expired referral requires reconciliation",
        },
        409
      );
    }

    // Prevent duplicate CareScriber referrals

    if (referral.released_at) {
      return reply({
        received: true,
        alreadyReleased: true,
      });
    }

    const paidAt =
      referral.paid_at ||
      new Date().toISOString();

    // Record successful payment

    const { error: paymentError } = await db
      .from(TABLE)
      .update({
        payment_status: "paid",
        stripe_payment_intent_id: paymentIntent,
        paid_at: paidAt,
      })
      .eq("id", id)
      .in("payment_status", ["pending", "paid"]);

    if (paymentError) throw paymentError;

    // Claim referral to prevent concurrent delivery

    const claim = randomUUID();

    const stale = new Date(
      Date.now() - 5 * 60000
    ).toISOString();

    const { data: claimed, error: claimError } =
      await db
        .from(TABLE)
        .update({
          release_claim: claim,
          release_claim_at:
            new Date().toISOString(),
        })
        .eq("id", id)
        .eq("payment_status", "paid")
        .eq("stripe_session_id", session.id)
        .is("released_at", null)
        .or(
          "release_claim.is.null,release_claim_at.lt." +
            stale
        )
        .select("id")
        .maybeSingle();

    if (claimError) throw claimError;

    if (!claimed) {
      return reply(
        {
          error:
            "Referral release in progress; retry",
        },
        503
      );
    }

    try {
      // Retrieve stored patient demographics

      const patient = referral.patient_snapshot;

      const [firstName, ...surnameParts] =
        String(patient.full_name)
          .trim()
          .split(/\s+/);

      const surname = surnameParts.join(" ");

      const consultationTypes: Record<
        string,
        string
      > = {
        new_gp: "New GP consultation",
        prescription_review:
          "Prescription assessment",
        follow_up: "GP follow-up",
      };

      const consultationType =
        consultationTypes[referral.kind] ||
        "GP consultation";

      // Prepare referral for CareScriber inbox

      const payload = {
        referralCode: referral.referral_code,

        consentToken: referral.consent_token,
        consent_given: true,
        consent_at: referral.consent_at,
        consent_version: referral.consent_version,

        patientFirstName: firstName,
        patientSurname: surname,
        patientName: patient.full_name,

        patientEmail: patient.email,
        patientMobile: patient.mobile,
        dateOfBirth: patient.dob,
        gender: patient.gender,

        consultationReason:
          consultationType +
          ": " +
          referral.reason,

        // Send actual discounted amount paid

        consultationFee: amountPaid,
        currency: "ZAR",

        paymentStatus: "paid",
        queueStatus: "waiting",
        referralStatus: "ready_for_doctor",

        stripeSessionId: session.id,
        stripePaymentIntentId: paymentIntent,
        paidAt,

        source: "calgpt",
        test: !cfg.live,
      };

      // Submit verified paid referral to CareScriber

      const response = await fetch(
        cfg.endpoint,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",

            Authorization:
              "Bearer " + cfg.receiverKey,

            "x-api-key": cfg.receiverKey,

            "Idempotency-Key":
              referral.referral_code,
          },

          body: JSON.stringify(payload),

          cache: "no-store",

          signal: AbortSignal.timeout(20000),
        }
      );

      const result = await response
        .json()
        .catch(() => null);

      if (
        !response.ok ||
        result?.success !== true
      ) {
        throw new Error(
          "CareScriber did not confirm referral"
        );
      }

      // Confirm successful referral delivery

      const { error: releaseError } = await db
        .from(TABLE)
        .update({
          released_at:
            new Date().toISOString(),

          receiver_ref:
            referral.referral_code,

          release_claim: null,
          release_claim_at: null,
        })
        .eq("id", id)
        .eq("release_claim", claim);

      if (releaseError) throw releaseError;

    } catch (err) {
      // Release claim to allow Stripe webhook retry

      await db
        .from(TABLE)
        .update({
          release_claim: null,
          release_claim_at: null,
        })
        .eq("id", id)
        .eq("release_claim", claim);

      throw err;
    }

    return reply({
      received: true,
      paymentStatus: "paid",
      released: true,
      originalAmount: AMOUNT / 100,
      discountAmount,
      amountPaid,
      currency: "ZAR",
    });

  } catch {
    return reply(
      {
        error:
          "Payment/referral processing requires retry",
      },
      503
    );
  }
}
