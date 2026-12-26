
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

  let stage = "session_validation";
  let receiverStatus: number | null = null;
  let receiverFailure: string | null = null;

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

    stage = "referral_lookup";

    const { data: referral, error } = await db
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .single();

    if (error || !referral) {
      throw new Error("Missing referral");
    }

    if (
      referral.livemode !== cfg.live ||
      referral.stripe_session_id !== session.id ||
      session.client_reference_id !== id ||
      session.mode !== "payment"
    ) {
      return reply(
        { error: "Session mismatch" },
        409
      );
    }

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

    // ==========================================
    // VALIDATE PAYMENT
    // ==========================================

    stage = "payment_validation";

    if (session.status !== "complete") {
      return reply(
        { error: "Checkout not complete" },
        409
      );
    }

    const subtotal = session.amount_subtotal;
    const total = session.amount_total;

    const discount =
      session.total_details?.amount_discount ?? 0;

    const tax =
      session.total_details?.amount_tax ?? 0;

    const shipping =
      session.total_details?.amount_shipping ?? 0;

    if (
      subtotal !== AMOUNT ||
      referral.amount_minor !== AMOUNT ||
      session.currency !== "zar" ||
      total === null ||
      !Number.isInteger(total) ||
      !Number.isInteger(discount) ||
      total < 0 ||
      discount < 0 ||
      discount > AMOUNT ||
      tax !== 0 ||
      shipping !== 0 ||
      total !== subtotal - discount
    ) {
      return reply(
        { error: "Amount or currency mismatch" },
        409
      );
    }

    // ==========================================
    // PROMOTION AND VOUCHER SUPPORT
    // ==========================================

    const promotion =
      session.discounts?.[0]?.promotion_code;

    const promotionCodeId =
      typeof promotion === "string"
        ? promotion
        : promotion?.id ?? null;

    const fullDiscount =
      total === 0 &&
      discount === AMOUNT &&
      Boolean(promotionCodeId);

    const paymentIntent =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id ?? null;

    if (fullDiscount) {
      if (
        session.payment_status !== "paid" &&
        session.payment_status !==
          "no_payment_required"
      ) {
        return reply({ received: true });
      }
    } else {
      if (session.payment_status !== "paid") {
        return reply({ received: true });
      }

      if (total <= 0 || !paymentIntent) {
        return reply(
          { error: "Invalid payment settlement" },
          409
        );
      }
    }

    const settlementType = fullDiscount
      ? "full_discount"
      : discount > 0
        ? "partial_discount"
        : "card_payment";

    if (referral.payment_status === "expired") {
      return reply(
        {
          error:
            "Expired referral requires reconciliation",
        },
        409
      );
    }

    if (referral.released_at) {
      return reply({
        received: true,
        alreadyReleased: true,
      });
    }

    const paidAt =
      referral.paid_at ||
      new Date(event.created * 1000).toISOString();

    // ==========================================
    // RECORD PAYMENT
    // ==========================================

    stage = "record_payment";

    const {
      data: updated,
      error: paymentError,
    } = await db
      .from(TABLE)
      .update({
        payment_status: "paid",
        stripe_payment_intent_id: paymentIntent,
        amount_paid_minor: total,
        discount_minor: discount,
        stripe_promotion_code_id: promotionCodeId,
        settlement_type: settlementType,
        paid_at: paidAt,
      })
      .eq("id", id)
      .eq("stripe_session_id", session.id)
      .in("payment_status", ["pending", "paid"])
      .select("id")
      .maybeSingle();

    if (paymentError) throw paymentError;

    if (!updated) {
      return reply(
        { error: "Payment state changed; retry" },
        503
      );
    }

    // ==========================================
    // PREVENT DUPLICATE REFERRALS
    // ==========================================

    stage = "claim_referral";

    const claim = randomUUID();

    const stale = new Date(
      Date.now() - 5 * 60000
    ).toISOString();

    const {
      data: claimed,
      error: claimError,
    } = await db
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
      const { data: current } = await db
        .from(TABLE)
        .select("released_at")
        .eq("id", id)
        .single();

      if (current?.released_at) {
        return reply({
          received: true,
          alreadyReleased: true,
        });
      }

      return reply(
        {
          error:
            "Referral release in progress; retry",
        },
        503
      );
    }

    try {
      stage = "prepare_referral";

      const patient = referral.patient_snapshot;

      if (
        !patient ||
        !patient.full_name ||
        !referral.consent_at
      ) {
        throw new Error(
          "Missing patient or consent information"
        );
      }

      // ========================================
      // ADULT AND CAREGIVER BOOKINGS
      // ========================================

      const caregiver =
        referral.consent_version ===
        "gp-caregiver-booking-v1";

      if (
        !caregiver &&
        referral.consent_version !==
          "gp-referral-v1"
      ) {
        throw new Error("Unknown consent version");
      }

      if (caregiver) {
        stage = "caregiver_authorisation";

        if (
          patient.contact_role !== "caregiver" ||
          patient.clinical_consent_pending !== true ||
          !String(patient.guardian_name || "").trim() ||
          !String(
            patient.guardian_relationship || ""
          ).trim() ||
          !String(patient.guardian_email || "").trim() ||
          String(patient.guardian_email)
            .trim()
            .toLowerCase() !==
            String(patient.email || "")
              .trim()
              .toLowerCase()
        ) {
          throw new Error(
            "Incomplete caregiver booking record"
          );
        }

        const { data: link, error: linkError } =
          await db
            .from("calgpt_profiles")
            .select("id")
            .eq("id", referral.patient_id)
            .eq("guardian_user_id", referral.user_id)
            .is("user_id", null)
            .is("guardian_revoked_at", null)
            .not("guardian_consented_at", "is", null)
            .maybeSingle();

        if (linkError || !link) {
          throw new Error(
            "Caregiver authorisation requires review"
          );
        }

        if (
          cfg.live &&
          process.env
            .CALGPT_CAREGIVER_REFERRAL_VERIFIED !==
            "true"
        ) {
          throw new Error(
            "Caregiver referral release is disabled"
          );
        }
      }

      stage = "prepare_referral";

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

      // ========================================
      // CARESCRIBER REFERRAL PAYLOAD
      // ========================================

      const payload = {
        referralCode: referral.referral_code,

        consentToken: referral.consent_token,

        consent_given: caregiver ? null : true,

        consent_at: referral.consent_at,
        consent_version: referral.consent_version,

        patientFirstName: firstName,
        patientSurname: surname,
        patientName: patient.full_name,

        patientEmail: caregiver
          ? null
          : patient.email,

        patientMobile: caregiver
          ? null
          : patient.mobile,

        dateOfBirth: patient.dob,
        gender: patient.gender,

        ...(caregiver
          ? {
              contactRole: "caregiver",

              caregiverName:
                patient.guardian_name,

              caregiverRelationship:
                patient.guardian_relationship,

              caregiverEmail:
                patient.guardian_email,

              bookingAuthorisationGiven: true,

              bookingAuthorisedAt:
                referral.consent_at,

              clinicalConsentPending: true,
            }
          : {}),

        consultationReason:
          consultationType +
          ": " +
          referral.reason,

        consultationFee: AMOUNT / 100,

        amountPaid: total / 100,
        discountAmount: discount / 100,
        settlementType,
        stripePromotionCodeId: promotionCodeId,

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

      // ========================================
      // SEND REFERRAL TO CARESCRIBER
      // ========================================

      stage = "carescriber_delivery";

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

          redirect: "error",

          signal: AbortSignal.timeout(20000),
        }
      );

      receiverStatus = response.status;

      const result = await response
        .json()
        .catch(() => null);

      // ========================================
      // CARESCRIBER DELIVERY DIAGNOSTICS
      // ========================================

      if (
        !response.ok ||
        result?.success !== true ||
        (
          caregiver &&
          (
            result?.contactRole !== "caregiver" ||
            result?.clinicalConsentPending !== true
          )
        )
      ) {
        receiverFailure = !response.ok
          ? ({
              400: "validation",
              401: "authentication",
              403: "forbidden",
              404: "endpoint_not_found",
              409: "conflict",
              429: "rate_limit",
              503: "receiver_unavailable",
            } as Record<number, string>)[
              response.status
            ] || "http_error"
          : result?.success !== true
            ? "missing_success_acknowledgement"
            : "caregiver_acknowledgement_mismatch";

        console.error(
          "CareScriber delivery failed",
          {
            status: receiverStatus,
            category: receiverFailure,
            eventId: event.id,
          }
        );

        throw new Error(
          "CareScriber did not confirm referral"
        );
      }

      // ========================================
      // CONFIRM REFERRAL DELIVERY
      // ========================================

      stage = "confirm_release";

      const {
        data: released,
        error: releaseError,
      } = await db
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
        .eq("release_claim", claim)
        .select("id")
        .maybeSingle();

      if (releaseError) throw releaseError;

      if (!released) {
        throw new Error("Release claim lost");
      }

    } catch (err) {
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

    // ==========================================
    // SUCCESSFUL PAYMENT AND REFERRAL
    // ==========================================

    return reply({
      received: true,
      paymentStatus: "paid",
      settlementType,
      amountPaid: total / 100,
      discount: discount / 100,
      released: true,
    });

  } catch (err) {

    // ==========================================
    // DETAILED FAILURE RESPONSE
    // ==========================================

    if (
      stage === "carescriber_delivery" &&
      !receiverFailure
    ) {
      receiverFailure =
        err instanceof Error &&
        (
          err.name === "TimeoutError" ||
          err.name === "AbortError"
        )
          ? "timeout"
          : "network_or_redirect_failure";
    }

    console.error(
      "CalGPT webhook processing failed",
      {
        stage,
        eventId: event.id,
        receiverStatus,
        receiverFailure,
      }
    );

    return reply(
      {
        error:
          "Payment/referral processing requires retry",

        stage,

        ...(stage === "carescriber_delivery"
          ? {
              receiverStatus,
              receiverFailure,
            }
          : {}),
      },
      503
    );
  }
}
