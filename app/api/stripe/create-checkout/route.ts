import { randomInt, randomUUID } from "node:crypto";

import {
  actor,
  admin,
  config,
  reply,
  TABLE,
  AMOUNT,
  uuid,
} from "../_shared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const kinds = [
  "new_gp",
  "prescription_review",
  "follow_up",
];

// ============================================
// CHECK PAYMENT STATUS
// ============================================

export async function GET(req: Request) {
  let stage = "authentication";

  try {
    const a = await actor(req);

    if (!a) {
      return reply(
        { error: "Sign in required" },
        401
      );
    }

    const params = new URL(req.url).searchParams;
    const id = params.get("id");
    const patientId = params.get("patientId");

    if (
      !uuid(patientId) ||
      (id !== null && !uuid(id))
    ) {
      return reply(
        { error: "Invalid consultation reference" },
        400
      );
    }

    stage = "checkout mode";

    const mode = process.env.CALGPT_CHECKOUT_MODE;

    if (mode !== "live" && mode !== "test") {
      return reply(
        {
          error:
            "CALGPT_CHECKOUT_MODE must be exactly live or test.",
        },
        503
      );
    }

    // VERIFY CURRENT PATIENT OR CAREGIVER ACCESS

    const { data: access, error: accessError } =
      await a.client.rpc(
        "calgpt_patient_demographics_v1",
        { p_id: patientId }
      );

    if (
      accessError ||
      !Array.isArray(access?.profiles) ||
      !access.profiles.some(
        (p: { id: string }) => p.id === patientId
      )
    ) {
      return reply(
        { error: "Patient access unavailable" },
        403
      );
    }

    stage = "Supabase payment lookup";

    let q = admin()
      .from(TABLE)
      .select(
        "id,patient_id,payment_status,released_at,referral_code,consent_token,livemode,kind"
      )
      .eq("user_id", a.user.id)
      .eq("patient_id", patientId);

    if (id) {
      q = q.eq("id", id);
    } else {
      q = q
        .is("released_at", null)
        .in("payment_status", ["pending", "paid"])
        .eq("livemode", mode === "live")
        .order("created_at", { ascending: false })
        .limit(1);
    }

    const { data, error } = await q.maybeSingle();

    if (error) {
      console.error(
        "[CalGPT GET] Payment lookup failed",
        { code: error.code || "DATABASE_ERROR" }
      );

      return reply(
        {
          error:
            "Supabase payment lookup failed: " +
            (error.code || "DATABASE_ERROR"),
        },
        503
      );
    }

    if (!data) {
      return reply({ status: "none" });
    }

    return reply({
      id: data.id,

      status: data.released_at
        ? "referred"
        : data.payment_status,

      kind: data.kind,

      reference: data.referral_code,

      consentToken: data.released_at
        ? data.consent_token
        : null,

      test: !data.livemode,
    });

  } catch {
    console.error(
      "[CalGPT GET] Failed at stage:",
      stage
    );

    return reply(
      {
        error:
          "Unable to check payment status. Failed at: " +
          stage,
      },
      503
    );
  }
}

// ============================================
// CREATE STRIPE CHECKOUT
// ============================================

export async function POST(req: Request) {
  let stage = "authentication";

  try {
    const a = await actor(req);

    if (!a) {
      return reply(
        { error: "Sign in required" },
        401
      );
    }

    const b = await req.json().catch(() => null);

    const resume = b?.resume === true;

    if (
      !b ||
      !uuid(b.patientId) ||
      !uuid(b.requestId) ||
      !kinds.includes(b.kind) ||
      (
        !resume &&
        (
          b.consent !== true ||
          typeof b.reason !== "string" ||
          !b.reason.trim() ||
          b.reason.length > 2000
        )
      )
    ) {
      return reply(
        {
          error:
            "Complete consultation details and consent",
        },
        400
      );
    }

    // ============================================
    // STRIPE AND CARESCRIBER CONFIGURATION
    // ============================================

    stage = "Stripe and CareScriber configuration";

    let cfg: ReturnType<typeof config>;

    try {
      cfg = config();

    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "";

      const allowedMessages = [
        "Invalid checkout mode",
        "Stripe key/mode mismatch",
        "Invalid CareScriber endpoint",
        "Use a separate CareScriber sandbox receiver for test payments",
        "CareScriber production receiver has not been verified",
        "Invalid CalGPT application URL",
      ];

      const allowedVariables = [
        "CALGPT_CHECKOUT_MODE",
        "STRIPE_SECRET_KEY",
        "STRIPE_WEBHOOK_SECRET",
        "CARESCRIBER_API_URL",
        "CARESCRIBER_API_SECRET",
        "CALGPT_APP_URL",
      ];

      const safeMessage =
        allowedMessages.includes(message) ||
        allowedVariables.some(
          name =>
            message ===
            "Missing configuration: " + name
        )
          ? message
          : "Invalid Stripe or CareScriber configuration.";

      console.error(
        "[CalGPT configuration]",
        safeMessage
      );

      return reply(
        { error: safeMessage },
        503
      );
    }

    // ============================================
    // RETRIEVE AUTHENTICATED PATIENT
    // ============================================

    stage = "patient demographics";

    const { data: pdata, error: pe } =
      await a.client.rpc(
        "calgpt_patient_demographics_v1",
        { p_id: b.patientId }
      );

    const p = Array.isArray(pdata?.profiles)
      ? pdata.profiles.find(
          (v: { id: string }) =>
            v.id === b.patientId
        )
      : null;

    const age = Number(p?.age);

    // ============================================
    // ADULT AND CAREGIVER PATIENT ACCESS
    // ============================================

    const adultPatient =
      Number.isFinite(age) &&
      age >= 18 &&
      !p?.guardian_name;

    const caregiverPatient =
      Number.isInteger(age) &&
      age >= 12 &&
      age <= 17 &&
      Boolean(
        p?.guardian_name &&
        p?.relationship &&
        p?.guardian_email
      ) &&
      String(p?.guardian_email)
        .trim()
        .toLowerCase() ===
      String(a.user.email || "")
        .trim()
        .toLowerCase();

    if (
      pe ||
      !p ||
      !a.user.email ||
      (!adultPatient && !caregiverPatient)
    ) {
      return reply(
        {
          error:
            "Adult patient or registered caregiver access required",
        },
        403
      );
    }

    // ============================================
    // VERIFY CAREGIVER RELATIONSHIP
    // ============================================

    if (caregiverPatient) {
      const { data: link, error: linkError } =
        await admin()
          .from("calgpt_profiles")
          .select("id")
          .eq("id", b.patientId)
          .eq("guardian_user_id", a.user.id)
          .is("user_id", null)
          .is("guardian_revoked_at", null)
          .not("guardian_consented_at", "is", null)
          .maybeSingle();

      if (linkError || !link) {
        return reply(
          {
            error: "Active caregiver access required",
          },
          403
        );
      }

      // Prevent live charges until the downstream
      // caregiver referral integration is verified.

      if (
        cfg.live &&
        process.env.CALGPT_CAREGIVER_REFERRAL_VERIFIED
          !== "true"
      ) {
        return reply(
          {
            error:
              "Caregiver booking is not yet enabled for live payments.",
          },
          503
        );
      }

      if (
        !resume &&
        b.caregiverAuthorisation !== true
      ) {
        return reply(
          {
            error:
              "Caregiver booking authorisation required",
          },
          400
        );
      }
    }

    const consentVersion = caregiverPatient
      ? "gp-caregiver-booking-v1"
      : "gp-referral-v1";

    // ============================================
    // EXISTING PAYMENT RECORD
    // ============================================

    stage = "existing payment lookup";

    const db = admin();

    const { data: prior, error: priorErr } =
      await db
        .from(TABLE)
        .select("*")
        .eq("id", b.requestId)
        .maybeSingle();

    if (priorErr) throw priorErr;

    let row = prior;

    if (
      row &&
      (
        row.user_id !== a.user.id ||
        row.patient_id !== b.patientId ||
        row.livemode !== cfg.live ||
        row.consent_version !== consentVersion
      )
    ) {
      return reply(
        { error: "Invalid consultation reference" },
        409
      );
    }

    // ============================================
    // CREATE CONSULTATION PAYMENT RECORD
    // ============================================

    if (!row) {
      if (resume) {
        return reply(
          { error: "Pending consultation not found" },
          404
        );
      }

      const name = String(
        p.full_name || ""
      ).trim();

      if (!name) {
        return reply(
          { error: "Patient name missing" },
          400
        );
      }

      // ============================================
      // PATIENT AND CAREGIVER DETAILS
      // ============================================

      const snapshot = cfg.live
        ? {
            full_name: name,

            dob: p.dob,

            gender: p.gender,

            mobile:
              String(p.dial_code || "") +
              " " +
              String(p.mobile || ""),

            email: a.user.email,

            ...(caregiverPatient
              ? {
                  contact_role: "caregiver",

                  guardian_name: p.guardian_name,

                  guardian_relationship:
                    p.relationship,

                  guardian_email: p.guardian_email,

                  clinical_consent_pending: true,
                }
              : {}),
          }
        : {
            full_name: "Test Patient",

            dob: caregiverPatient
              ? `${new Date().getUTCFullYear() - 15}-01-01`
              : "1990-01-01",

            gender: "Not specified",

            mobile: "0000000000",

            email: "test@example.invalid",

            ...(caregiverPatient
              ? {
                  contact_role: "caregiver",

                  guardian_name: "Test Caregiver",

                  guardian_relationship:
                    "Legal guardian",

                  guardian_email:
                    "test@example.invalid",

                  clinical_consent_pending: true,
                }
              : {}),
          };

      stage = "payment record creation";

      const { data, error } = await db
        .from(TABLE)
        .insert({
          id: b.requestId,

          user_id: a.user.id,

          patient_id: b.patientId,

          referral_code:
            "CG-" + randomUUID().toUpperCase(),

          consent_token: String(
            randomInt(100000, 1000000)
          ),

          consent_version: consentVersion,

          patient_snapshot: snapshot,

          kind: b.kind,

          reason: cfg.live
            ? b.reason.trim()
            : "Fictional test consultation",

          livemode: cfg.live,
        })
        .select("*")
        .single();

      if (error || !data) {
        if (error?.code === "23505") {
          return reply(
            {
              error:
                "A checkout is already pending. Resume it before paying again.",
            },
            409
          );
        }

        throw error || Error("Insert failed");
      }

      row = data;
    }

    // ============================================
    // PREVENT DUPLICATE PAYMENTS
    // ============================================

    if (row.payment_status !== "pending") {
      return reply(
        {
          error:
            "This consultation is no longer awaiting payment",
        },
        409
      );
    }

    // ============================================
    // CHECK EXISTING STRIPE SESSION
    // ============================================

    if (row.stripe_session_id) {
      stage = "existing Stripe session";

      let existing =
        await cfg.stripe.checkout.sessions.retrieve(
          row.stripe_session_id
        );

      if (
        existing.status === "open" &&
        existing.payment_status === "unpaid" &&
        existing.allow_promotion_codes === true &&
        existing.url
      ) {
        return reply({
          url: existing.url,
          id: row.id,
          test: !cfg.live,
        });
      }

      // Expire old unpaid sessions that do not
      // support promotional codes.

      if (
        existing.status === "open" &&
        existing.payment_status === "unpaid" &&
        existing.allow_promotion_codes !== true
      ) {
        stage = "expiring old Stripe session";

        try {
          existing =
            await cfg.stripe.checkout.sessions.expire(
              existing.id
            );

        } catch {
          existing =
            await cfg.stripe.checkout.sessions.retrieve(
              existing.id
            );
        }
      }

      if (
        existing.status === "expired" &&
        existing.payment_status === "unpaid"
      ) {
        stage = "updating expired checkout";

        const { error } = await db
          .from(TABLE)
          .update({
            payment_status: "expired",
          })
          .eq("id", row.id)
          .eq("stripe_session_id", existing.id)
          .eq("payment_status", "pending");

        if (error) throw error;

        return reply(
          {
            status: "expired",

            error:
              "Old unpaid checkout expired. Refresh payment status and start a new consultation checkout.",
          },
          409
        );
      }

      return reply(
        {
          error:
            "Checkout cannot be resumed. Refresh payment status. Do not pay again if charged.",
        },
        409
      );
    }

    // PREVENT UNSAFE REUSE OF IDEMPOTENCY KEYS

    if (
      Date.now() - Date.parse(row.created_at) >
      23 * 3600000
    ) {
      return reply(
        {
          error:
            "Checkout needs reconciliation before retrying",
        },
        409
      );
    }

    // ============================================
    // CREATE STRIPE CHECKOUT - R250
    // ============================================

    stage = "Stripe checkout session creation";

    const session =
      await cfg.stripe.checkout.sessions.create(
        {
          mode: "payment",

          allow_promotion_codes: true,

          payment_method_types: ["card"],

          line_items: [
            {
              price_data: {
                currency: "zar",

                unit_amount: AMOUNT,

                product_data: {
                  name:
                    "CalGPT Virtual GP Consultation",
                },
              },

              quantity: 1,
            },
          ],

          metadata: {
            source: "calgpt",

            referral_id: row.id,
          },

          client_reference_id: row.id,

          success_url:
            cfg.origin +
            "/account?payment=return&consultation_id=" +
            row.id,

          cancel_url:
            cfg.origin +
            "/account?payment=cancelled&consultation_id=" +
            row.id,
        },

        {
          idempotencyKey: "calgpt-" + row.id,
        }
      );

    if (!session.url) {
      throw Error("No checkout URL");
    }

    // ============================================
    // SAVE STRIPE SESSION REFERENCE
    // ============================================

    stage = "saving Stripe session reference";

    const { error: saveErr } = await db
      .from(TABLE)
      .update({
        stripe_session_id: session.id,
      })
      .eq("id", row.id)
      .eq("payment_status", "pending");

    if (saveErr) throw saveErr;

    // ============================================
    // REDIRECT PATIENT TO STRIPE
    // ============================================

    return reply({
      url: session.url,

      id: row.id,

      test: !cfg.live,
    });

  } catch {
    console.error(
      "[CalGPT POST] Failed at stage:",
      stage
    );

    return reply(
      {
        error:
          "Checkout unavailable at: " +
          stage +
          ". Do not submit another payment if charged.",
      },
      503
    );
  }
}
