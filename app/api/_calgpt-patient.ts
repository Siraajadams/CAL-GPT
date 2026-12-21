import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const foodGroups = [
  "Fruit",
  "Vegetables",
  "Grains and starches",
  "Protein foods",
  "Dairy or alternatives",
  "Fats and oils",
  "Other food",
  "Unclear",
] as const;

export function failure(error: string, status: number) {
  return NextResponse.json(
    { success: false, error },
    { status }
  );
}

export async function patientContext(
  req: Request,
  patientId: unknown
) {
  const token = req.headers.get("authorization");

  if (!token?.startsWith("Bearer ")) {
    return {
      response: failure("Sign in required", 401),
    } as const;
  }

  if (
    typeof patientId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      patientId
    )
  ) {
    return {
      response: failure("Select a patient", 400),
    } as const;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anon) {
    return {
      response: failure("Account service is not configured", 503),
    } as const;
  }

  const client = createClient(url, anon, {
    global: {
      headers: {
        Authorization: token,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data: verified, error } =
    await client.auth.getUser(token.slice(7));

  if (error || !verified.user) {
    return {
      response: failure("Sign in again", 401),
    } as const;
  }

  const { data: ready, error: readyError } =
    await client.rpc("calgpt_dashboard_ready_v1", {
      p_id: patientId,
    });

  if (readyError || ready !== true) {
    return {
      response: failure("Patient access unavailable", 403),
    } as const;
  }

  const { data: patientData, error: patientError } =
    await client.rpc("calgpt_patient_demographics_v1", {
      p_id: patientId,
    });

  const patient = Array.isArray(patientData?.profiles)
    ? patientData.profiles.find(
        (p: { id: string }) => p.id === patientId
      )
    : null;

  if (patientError || !patient) {
    return {
      response: failure("Patient access unavailable", 403),
    } as const;
  }

  return {
    client,
    patientId,
    adult:
      Number(patient.age) >= 18 &&
      !patient.guardian_name,
  } as const;
}
