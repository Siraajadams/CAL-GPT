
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

const kinds = [
  "new_gp",
  "prescription_review",
  "follow_up",
];

export async function GET(req: Request) {
  try {
    const a = await actor(req);

    if (!a) {
      return reply({ error: "Sign in required" }, 401);
    }

    const params = new URL(req.url).searchParams;
    const id = params.get("id");
    const patientId = params.get("patientId");

    if (!uuid(id) && !uuid(patientId)) {
      return reply({ error: "Invalid reference" }, 400);
    }

    let q = admin()
      .from(TABLE)
      .select(
        "id,patient_id,payment_status,released_at,referral_code,consent_token,livemode,kind"
      )
      .eq("user_id", a.user.id);

    if (uuid(patientId)) {
      q = q.eq("patient_id", patientId);
    }

    if (uuid(id)) {
      q = q.eq("id", id);
    } else {
      q = q
        .is("released_at", null)
        .in("payment_status", ["pending", "paid"])
        .eq("livemode", config().live)
        .order("created_at", { ascending: false })
        .limit(1);
    }

    const { data, error } = await q.maybeSingle();

    if (error) {
      return reply(
        { error: "Consultation lookup failed" },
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
    return reply(
      { error: "Unable to check payment status" },
      503
    );
  }
}

export async function POST(req: Request) {
  try {
    const a = await actor(req);

    if (!a) {
      return reply({ error: "Sign in required" }, 401);
    }

    const b = await req.json().catch(() => null);

    if (
      !b ||
      !uuid(b.patientId) ||
      !uuid(b.requestId) ||
      !kinds.includes(b.kind) ||
      (
        !b.resume &&
        (
          b.consent !== true ||
          typeof b.reason !== "string" ||
          !b.reason.trim() ||
          b.reason.length > 2000
        )
      )
    ) {
      return reply(
        { error: "Complete consultation details and consent" },
        400
      );
    }

    const cfg = config();

    // Retrieve authenticated patient profile.

    const { data: pdata, error: pe } =
      await a.client.rpc(
        "calgpt_patient_demographics_v1",
        { p_id: b.patientId }
      );

    const p = Array.isArray(pdata?.profiles)
      ? pdata.profiles.find(
          (v: { id: string }) => v.id === b.patientId
        )
      : null;

    if (
      pe ||
      !p ||
      Number(p.age) < 18 ||
      p.guardian_name ||
      !a.user.email
    ) {
      return reply(
        { error: "Adult patient access required" },
        403
      );
    }

    const db = admin();

    const { data: prior, error: priorErr } = await db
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
        row.livemode !== cfg.live
      )
    ) {
      return reply(
        { error: "Invalid consultation reference" },
        409
      );
    }

    // Create consultation payment record.

    if (!row) {
      if (b.resume) {
        return reply(
          { error: "Pending consultation not found" },
          404
        );
      }

      const name = String(p.full_name || "").trim();

      if (!name) {
        return reply(
          { error: "Patient name missing" },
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
          consent_version: "gp-referral-v1",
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

    // Prevent duplicate payments.

    if (row.payment_status !== "pending") {
      return reply(
        {
          error:
            "This consultation is no longer awaiting payment",
        },
        409
      );
    }

    if (row.stripe_session_id) {
      const existing =
        await cfg.stripe.checkout.sessions.retrieve(
          row.stripe_session_id
        );

      if (
        existing.status === "open" &&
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
            "This checkout has ended. Check payment status before starting another.",
        },
        409
      );
    }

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

    // Create Stripe Checkout — R250.

    const session =
      await cfg.stripe.checkout.sessions.create(
        {
          mode: "payment",

          payment_method_types: ["card"],

          line_items: [
            {
              price_data: {
                currency: "zar",
                unit_amount: AMOUNT,
                product_data: {
                  name: "CalGPT Virtual GP Consultation",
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

    // Save Stripe session reference.

    const { error: saveErr } = await db
      .from(TABLE)
      .update({
        stripe_session_id: session.id,
      })
      .eq("id", row.id)
      .eq("payment_status", "pending");

    if (saveErr) throw saveErr;

    return reply({
      url: session.url,
      id: row.id,
      test: !cfg.live,
    });

  } catch {
    return reply(
      {
        error:
          "Checkout unavailable. Check server configuration. Do not submit another payment if charged.",
      },
      503
    );
  }
}
