
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import Stripe from "stripe";

// Consultation configuration

export const TABLE = "calgpt_paid_consultations";

export const AMOUNT = 25000; // R250.00

// Validate UUID references

export const uuid = (v: unknown): v is string =>
  typeof v === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

// Standard API response

export function reply(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

// Environment variables

export function env(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error("Missing configuration: " + name);
  }

  return value;
}

// Stripe and CareScriber configuration

export function config() {
  const mode = env("CALGPT_CHECKOUT_MODE");

  if (mode !== "test" && mode !== "live") {
    throw new Error("Invalid checkout mode");
  }

  const key = env("STRIPE_SECRET_KEY");

  // Support standard and restricted Stripe API keys.
  // Live keys must only be used in live mode.
  // Test keys must only be used in test mode.

  const validStripeKey =
    mode === "live"
      ? key.startsWith("sk_live_") ||
        key.startsWith("rk_live_")
      : key.startsWith("sk_test_") ||
        key.startsWith("rk_test_");

  if (!validStripeKey) {
    throw new Error("Stripe key/mode mismatch");
  }

  // Validate CareScriber endpoint

  const endpoint = new URL(
    env("CARESCRIBER_API_URL")
  );

  if (
    endpoint.protocol !== "https:" ||
    endpoint.username ||
    endpoint.password
  ) {
    throw new Error("Invalid CareScriber endpoint");
  }

  // Prevent test referrals reaching production

  if (
    mode === "test" &&
    /(^|\.)carescriber\.com$/i.test(endpoint.hostname)
  ) {
    throw new Error(
      "Use a separate CareScriber sandbox receiver for test payments"
    );
  }

  // Verify production receiver readiness

  if (
    mode === "live" &&
    process.env.CALGPT_RECEIVER_VERIFIED !== "true"
  ) {
    throw new Error(
      "CareScriber production receiver has not been verified"
    );
  }

  // Validate CalGPT application URL

  const origin = new URL(
    env("CALGPT_APP_URL")
  );

  if (origin.protocol !== "https:") {
    throw new Error("Invalid CalGPT application URL");
  }

  // Return server-side configuration

  return {
    live: mode === "live",

    stripe: new Stripe(key),

    endpoint: endpoint.href,

    origin: origin.origin,

    receiverKey: env(
      "CARESCRIBER_API_SECRET"
    ),

    webhookKey: env(
      "STRIPE_WEBHOOK_SECRET"
    ),
  };
}

// Supabase server-side client

export function admin() {
  return createClient(
    env("NEXT_PUBLIC_SUPABASE_URL"),

    env("SUPABASE_SERVICE_ROLE_KEY"),

    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}

// Verify authenticated CalGPT patient

export async function actor(req: Request) {
  const token = req.headers
    .get("authorization")
    ?.match(/^Bearer (.+)$/i)?.[1];

  if (!token) {
    return null;
  }

  const client = createClient(
    env("NEXT_PUBLIC_SUPABASE_URL"),

    env("NEXT_PUBLIC_SUPABASE_ANON_KEY"),

    {
      global: {
        headers: {
          Authorization: "Bearer " + token,
        },
      },

      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );

  const { data, error } =
    await client.auth.getUser(token);

  if (
    error ||
    !data.user ||
    !data.user.email_confirmed_at ||
    data.user.is_anonymous
  ) {
    return null;
  }

  return {
    client,
    user: data.user,
  };
}
