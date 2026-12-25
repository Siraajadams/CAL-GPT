import {
  createHash,
  randomInt,
  randomUUID,
} from "node:crypto";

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

// Generate a stable replacement request ID.
// Repeated clicks use the same replacement ID.

function replacementId(previousId: string) {
  const hex = createHash("sha256")
    .update("calgpt-replacement:" + previousId)
    .digest("hex")
    .slice(0, 32)
    .split("");

  hex[12] = "4";
  hex[16] = "8";

  const value = hex.join("");

  return [
    value.slice(0, 8),
    value.slice(8, 12),
    value.slice(12, 16),
    value.slice(16, 20),
    value.slice(20, 32),
  ].join("-");
}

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
        {
          error: "Invalid consultation reference",
        },
        400
      );
    }

    stage = "checkout mode";

    const mode =
      process.env.CALGPT_CHECKOUT_MODE?.trim();

    if (mode !== "live" && mode !== "test") {
      return reply(
        {
          error:
            "CALGPT_CHECKOUT_MODE must be live or test",
        },
        503
      );
    }

    stage = "Supabase payment lookup";

    const db = admin();

    let q = db
      .from(TABLE)
      .select(
        "id,patient_id,payment_status,released_at,referral_code,consent_token,livemode,kind"
      )
      .eq("user_id", a.user.id)
      .eq("patient_id", patientId)
      .eq("livemode", mode === "live");

    if (id) {
      q = q.eq("id", id);
    } else {
      q = q
        .is("released_at", null)
        .in("payment_status", [
          "pending",
          "paid",
        ])
        .order("created_at", {
          ascending: false,
        })
        .limit(1);
    }

    const { data, error } =
      await q.maybeSingle();

    if (error) {
      console.error(
        "[CalGPT GET] Payment lookup failed",
        error.code
      );

      return reply(
        {
          error:
            "Unable to retrieve payment status",
        },
        503
      );
    }

    if (!data) {
      return reply({
        status: "none",
      });
    }

    // Look for a replacement checkout when
    // the requested consultation has expired.

    let current = data;

    for (
      let attempt = 0;
      current.payment_status === "expired" &&
      attempt < 10;
      attempt++
    ) {
      const nextId = replacementId(current.id);

      const {
        data: next,
        error: nextError,
      } = await db
        .from(TABLE)
        .select(
          "id,patient_id,payment_status,released_at,referral_code,consent_token,livemode,kind"
        )
        .eq("id", nextId)
        .eq("user_id", a.user.id)
        .eq("patient_id", patientId)
        .eq("livemode", mode === "live")
        .maybeSingle();

      if (nextError) throw nextError;

      if (!next) break;

      current = next;
    }

    return reply({
      id: current.id,

      status: current.released_at
        ? "referred"
        : current.payment_status,

      kind: current.kind,

      reference: current.referral_code,

      consentToken: current.released_at
        ? current.consent_token
        : null,

      test: !current.livemode,
    });

  } catch {
    console.error(
      "[CalGPT GET] Failed at:",
      stage
    );

    return reply(
      {
        error:
          "Unable to check payment status at: " +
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

    const b = await req
      .json()
      .catch(() => null);

    const resume = b?.resume === true;

    const validConsent =
      b?.consent === true &&
      typeof b?.reason === "string" &&
      b.reason.trim().length > 0 &&
      b.reason.length <= 2000;

    if (
      !b ||
      !uuid(b.patientId) ||
      !uuid(b.requestId) ||
      !kinds.includes(b.kind) ||
      (!resume && !validConsent)
    ) {
      return reply(
        {
          error:
            "Complete consultation details and consent",
        },
        400
      );
    }

    // ========================================
    // STRIPE AND CARESCRIBER CONFIGURATION
    // ========================================

    stage =
      "Stripe and CareScriber configuration";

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
          (name) =>
            message ===
            "Missing configuration: " + name
        )
          ? message
          : "Invalid Stripe or CareScriber configuration";

      console.error(
        "[CalGPT configuration]",
        safeMessage
      );

      return reply(
        { error: safeMessage },
        503
      );
    }

    // ========================================
    // AUTHENTICATED PATIENT DEMOGRAPHICS
    // ========================================

    stage = "patient demographics";

    const { data: pdata, error: pe } =
      await a.client.rpc(
        "calgpt_patient_demographics_v1",
        {
          p_id: b.patientId,
        }
      );

    const p = Array.isArray(pdata?.profiles)
      ? pdata.profiles.find(
          (v: { id: string }) =>
            v.id === b.patientId
        )
      : null;

    if (
      pe ||
      !p ||
      !Number.isFinite(Number(p.age)) ||
      Number(p.age) < 18 ||
      p.guardian_name ||
      !a.user.email
    ) {
      return reply(
        {
          error:
            "Adult patient access required",
        },
        403
      );
    }

    const db = admin();

    let requestId = b.requestId;

    let row: any = null;

    let replacingExpired = false;

    let ready = false;

    // ========================================
    // EXISTING PAYMENT AND EXPIRED RECOVERY
    // ========================================

    for (
      let attempt = 0;
      attempt < 10;
      attempt++
    ) {
      stage = "existing payment lookup";

      const {
        data: prior,
        error: priorErr,
      } = await db
        .from(TABLE)
        .select("*")
        .eq("id", requestId)
        .maybeSingle();

      if (priorErr) throw priorErr;

      row = prior;

      if (!row) {
        ready = true;
        break;
      }

      // Verify consultation ownership.

      if (
        row.user_id !== a.user.id ||
        row.patient_id !== b.patientId ||
        row.livemode !== cfg.live
      ) {
        return reply(
          {
            error:
              "Invalid consultation reference",
          },
          409
        );
      }

      // Never create another checkout for a
      // consultation that has already been paid.

      if (
        row.released_at ||
        row.paid_at ||
        row.payment_status === "paid"
      ) {
        return reply(
          {
            id: row.id,

            status: row.released_at
              ? "referred"
              : "paid",

            error:
              "This consultation has already been paid. Refresh payment status.",
          },
          409
        );
      }

      if (
        row.payment_status !== "pending" &&
        row.payment_status !== "expired"
      ) {
        return reply(
          {
            error:
              "Consultation requires payment reconciliation",
          },
          409
        );
      }

      if (!row.stripe_session_id) {
        if (
          row.payment_status === "expired"
        ) {
          return reply(
            {
              error:
                "Expired consultation requires reconciliation",
            },
            409
          );
        }

        ready = true;
        break;
      }

      // ======================================
      // VERIFY EXISTING STRIPE SESSION
      // ======================================

      stage = "existing Stripe session";

      let existing =
        await cfg.stripe.checkout.sessions.retrieve(
          row.stripe_session_id
        );

      if (
        existing.livemode !== cfg.live ||
        existing.client_reference_id !==
          row.id ||
        existing.metadata?.source !==
          "calgpt" ||
        existing.metadata?.referral_id !==
          row.id ||
        existing.mode !== "payment"
      ) {
        return reply(
          {
            error:
              "Stripe session reference mismatch",
          },
          409
        );
      }

      // Never reopen a completed checkout.

      if (
        existing.status === "complete" ||
        existing.payment_status === "paid" ||
        existing.payment_status ===
          "no_payment_required"
      ) {
        return reply(
          {
            id: row.id,

            status: "processing",

            error:
              "Payment is being reconciled. Refresh payment status. Do not pay again.",
          },
          409
        );
      }

      // Resume a valid coupon-enabled checkout.

      if (
        row.payment_status === "pending" &&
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

      // Expire old unpaid Stripe sessions
      // that do not support promotion codes.

      if (
        row.payment_status === "pending" &&
        existing.status === "open" &&
        existing.payment_status === "unpaid" &&
        existing.allow_promotion_codes !== true
      ) {
        stage =
          "expiring old Stripe checkout";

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

      // Only replace a confirmed expired
      // and unpaid Stripe checkout.

      if (
        existing.status !== "expired" ||
        existing.payment_status !== "unpaid"
      ) {
        return reply(
          {
            id: row.id,

            error:
              "Checkout requires reconciliation. Do not pay again if charged.",
          },
          409
        );
      }

      // Preserve old payment record.

      stage = "recording expired checkout";

      if (
        row.payment_status === "pending"
      ) {
        const {
          data: expired,
          error: expireError,
        } = await db
          .from(TABLE)
          .update({
            payment_status: "expired",
          })
          .eq("id", row.id)
          .eq(
            "stripe_session_id",
            existing.id
          )
          .eq("payment_status", "pending")
          .is("paid_at", null)
          .is("released_at", null)
          .select("id")
          .maybeSingle();

        if (expireError) throw expireError;

        if (!expired) {
          const {
            data: latest,
            error: latestError,
          } = await db
            .from(TABLE)
            .select(
              "payment_status,paid_at,released_at"
            )
            .eq("id", row.id)
            .single();

          if (latestError) throw latestError;

          if (
            latest.payment_status !==
              "expired" ||
            latest.paid_at ||
            latest.released_at
          ) {
            return reply(
              {
                error:
                  "Payment status changed. Refresh before continuing.",
              },
              409
            );
          }
        }
      }

      // Generate a fresh, stable checkout ID.

      requestId = replacementId(row.id);

      replacingExpired = true;

      row = null;
    }

    if (!ready) {
      return reply(
        {
          error:
            "Too many expired checkout references. Reconciliation required.",
        },
        409
      );
    }

    // ========================================
    // CREATE NEW CONSULTATION RECORD
    // ========================================

    if (!row) {
      if (resume && !replacingExpired) {
        return reply(
          {
            error:
              "Pending consultation not found",
          },
          404
        );
      }

      // Require fresh consent before creating
      // a replacement consultation.

      if (!validConsent) {
        return reply(
          {
            status: "expired",

            code: "NEW_CHECKOUT_REQUIRED",

            error:
              "Previous checkout expired. Complete consultation details and consent again.",
          },
          409
        );
      }

      // Check for another unresolved payment
      // belonging to the same patient.

      stage = "checking unresolved payments";

      const {
        data: unresolved,
        error: unresolvedError,
      } = await db
        .from(TABLE)
        .select("id,payment_status")
        .eq("user_id", a.user.id)
        .eq("patient_id", b.patientId)
        .eq("livemode", cfg.live)
        .is("released_at", null)
        .in("payment_status", [
          "pending",
          "paid",
        ])
        .neq("id", requestId)
        .limit(1)
        .maybeSingle();

      if (unresolvedError) {
        throw unresolvedError;
      }

      if (unresolved) {
        return reply(
          {
            id: unresolved.id,

            status:
              unresolved.payment_status,

            error:
              "An existing consultation requires attention. Refresh payment status.",
          },
          409
        );
      }

      const name = String(
        p.full_name || ""
      ).trim();

      if (!name) {
        return reply(
          {
            error: "Patient name missing",
          },
          400
        );
      }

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
          }
        : {
            full_name: "Test Patient",

            dob: "1990-01-01",

            gender: "Not specified",

            mobile: "0000000000",

            email: "test@example.invalid",
          };

      stage = "payment record creation";

      const { data, error } = await db
        .from(TABLE)
        .insert({
          id: requestId,

          user_id: a.user.id,

          patient_id: b.patientId,

          referral_code:
            "CG-" +
            randomUUID().toUpperCase(),

          consent_token: String(
            randomInt(100000, 1000000)
          ),

          consent_version:
            "gp-referral-v1",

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
          const {
            data: concurrent,
            error: concurrentError,
          } = await db
            .from(TABLE)
            .select("*")
            .eq("id", requestId)
            .eq("user_id", a.user.id)
            .eq("patient_id", b.patientId)
            .eq("livemode", cfg.live)
            .maybeSingle();

          if (concurrentError) {
            throw concurrentError;
          }

          if (!concurrent) {
            return reply(
              {
                error:
                  "A consultation is already pending. Refresh payment status.",
              },
              409
            );
          }

          row = concurrent;

        } else {
          throw (
            error ||
            new Error("Insert failed")
          );
        }

      } else {
        row = data;
      }
    }

    // ========================================
    // FINAL DUPLICATE PAYMENT PROTECTION
    // ========================================

    if (
      !row ||
      row.payment_status !== "pending" ||
      row.paid_at ||
      row.released_at
    ) {
      return reply(
        {
          error:
            "This consultation is no longer awaiting payment. Refresh payment status.",
        },
        409
      );
    }

    if (row.stripe_session_id) {
      stage = "checking concurrent checkout";

      const existing =
        await cfg.stripe.checkout.sessions.retrieve(
          row.stripe_session_id
        );

      if (
        existing.livemode === cfg.live &&
        existing.client_reference_id ===
          row.id &&
        existing.metadata?.source ===
          "calgpt" &&
        existing.metadata?.referral_id ===
          row.id &&
        existing.mode === "payment" &&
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

      return reply(
        {
          error:
            "Existing checkout requires reconciliation. Refresh payment status.",
        },
        409
      );
    }

    const age =
      Date.now() -
      Date.parse(row.created_at);

    if (
      !Number.isFinite(age) ||
      age > 23 * 3600000
    ) {
      return reply(
        {
          error:
            "Checkout requires reconciliation before retrying",
        },
        409
      );
    }

    // ========================================
    // CREATE STRIPE CHECKOUT
    // R250 WITH COUPON FIELD
    // ========================================

    stage = "Stripe checkout creation";

    const session =
      await cfg.stripe.checkout.sessions.create(
        {
          mode: "payment",

          // ENABLE PROMOTION CODE FIELD

          allow_promotion_codes: true,

          payment_method_types: [
            "card",
          ],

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
          idempotencyKey:
            "calgpt-" + row.id,
        }
      );

    if (!session.url) {
      throw new Error(
        "Stripe checkout URL missing"
      );
    }

    // ========================================
    // SAVE STRIPE SESSION REFERENCE
    // ========================================

    stage =
      "saving Stripe session reference";

    const {
      data: saved,
      error: saveErr,
    } = await db
      .from(TABLE)
      .update({
        stripe_session_id: session.id,
      })
      .eq("id", row.id)
      .eq("payment_status", "pending")
      .is("paid_at", null)
      .is("released_at", null)
      .or(
        "stripe_session_id.is.null,stripe_session_id.eq." +
          session.id
      )
      .select("id")
      .maybeSingle();

    if (saveErr) throw saveErr;

    if (!saved) {
      return reply(
        {
          error:
            "Payment status changed. Refresh before continuing.",
        },
        409
      );
    }

    // ========================================
    // REDIRECT TO STRIPE
    // ========================================

    return reply({
      url: session.url,

      id: row.id,

      status: "pending",

      replacedExpiredCheckout:
        replacingExpired,

      test: !cfg.live,
    });

  } catch {
    console.error(
      "[CalGPT POST] Failed at:",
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
