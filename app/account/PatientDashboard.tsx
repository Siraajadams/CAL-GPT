"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Patient = {
  id: string;
  full_name: string;
  dob: string;
  age: number;
  gender: string;
  country: string;
  dial_code: string;
  mobile: string;
  address: string | null;
  guardian_name: string | null;
  relationship: string | null;
  guardian_email: string | null;
};

const nutritionKeys = ["protein_g", "carbs_g", "fat_g", "sugar_g", "fibre_g"] as const;
type NutritionKey = typeof nutritionKeys[number];
type Nutrition = Partial<Record<NutritionKey, number>>;
const nutritionLabels: Record<NutritionKey, string> = {
  protein_g: "Protein", carbs_g: "Carbohydrates", fat_g: "Fat", sugar_g: "Sugar", fibre_g: "Fibre",
};
function readNutrition(value: unknown): Nutrition {
  if (!value || typeof value !== "object") return {};
  const source = value as Record<string, unknown>;
  const result: Nutrition = {};
  for (const key of nutritionKeys) {
    const v = source[key];
    if (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 5000) result[key] = v;
  }
  return result;
}
const examplePlan: Record<string,string> = {
  "Monday-Breakfast": "Greek yoghurt, berries and oats",
  "Monday-Lunch": "Chicken salad bowl",
  "Monday-Dinner": "Fish, vegetables and small starch",
  "Monday-Snack": "Apple with peanut butter",
  "Tuesday-Breakfast": "Eggs and toast",
  "Tuesday-Lunch": "Tuna wrap",
  "Tuesday-Dinner": "Lean mince, rice and vegetables",
  "Tuesday-Snack": "Plain yoghurt",
  "Wednesday-Breakfast": "Oats with banana",
  "Wednesday-Lunch": "Chicken wrap",
  "Wednesday-Dinner": "Steak and vegetables",
  "Wednesday-Snack": "Boiled eggs",
  "Thursday-Breakfast": "Smoothie bowl",
  "Thursday-Lunch": "Bean and chicken salad",
  "Thursday-Dinner": "Grilled hake and vegetables",
  "Thursday-Snack": "Carrot sticks and hummus",
  "Friday-Breakfast": "Cottage cheese toast",
  "Friday-Lunch": "Chicken protein bowl",
  "Friday-Dinner": "Turkey or lean burger bowl",
  "Friday-Snack": "Fruit and nuts",
  "Saturday-Breakfast": "Omelette",
  "Saturday-Lunch": "Grilled chicken and pap",
  "Saturday-Dinner": "Salmon or pilchards with vegetables",
  "Saturday-Snack": "Greek yoghurt",
  "Sunday-Breakfast": "High-protein oats",
  "Sunday-Lunch": "Roast chicken plate",
  "Sunday-Dinner": "Light soup and protein",
  "Sunday-Snack": "Apple or berries"
};
type ConsultationKind = "new_gp" | "prescription_review" | "follow_up";
type Meal = {
  id: string;
  scan_date: string;
  category: string;
  description: string;
  food_group: string;
  calories: number | null;
  confidence?: string | null;
  advice?: string | null;
  nutrition_estimates_v1?: Nutrition | null;
};

type Sleep = {
  log_date: string;
  hours: number;
  quality?: string | null;
};

type Activity = {
  id: string;
  log_date: string;
  activity: string;
  minutes: number;
};

type Weight = {
  id: string;
  log_date: string;
  weight: number;
  bmi: number | null;
  height_cm?: number | null;
};

type Water = {
  log_date: string;
  amount_ml: number;
};

type ActivityDay = {
  log_date: string;
  minutes: number;
};

type History = {
  enabled: boolean;
  details: Record<string, string | number | null>;
  meals: Meal[];
  sleep: Sleep[];
  activity: Activity[];
  activity_daily: ActivityDay[];
  water: Water[];
  weights: Weight[];
};

type Screen =
  | "dashboard"
  | "scanner"
  | "ehr"
  | "report"
  | "planner"
  | "consultation";

const card: CSSProperties = {
  background: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: 26,
  padding: 18,
  marginBottom: 16,
  boxShadow: "0 12px 30px rgba(2,6,23,.07)",
  overflowWrap: "anywhere",
};

const button: CSSProperties = {
  width: "100%",
  padding: "13px 12px",
  borderRadius: 14,
  border: 0,
  background: "#047857",
  color: "white",
  fontWeight: 800,
  fontSize: 16,
  cursor: "pointer",
  marginTop: 8,
};

const secondary: CSSProperties = {
  ...button,
  background: "#e4eee8",
  color: "#173e36",
};

const input: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: 12,
  border: "1px solid #c9d8d0",
  borderRadius: 12,
  margin: "6px 0 12px",
  fontSize: 16,
  fontFamily: "inherit",
};

function dateToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const part = (key: string) => parts.find(p => p.type === key)?.value || "";
  return part("year") + "-" + part("month") + "-" + part("day");
}

function measurement(value: unknown, min: number, max: number): number | null {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}
function bmiFrom(weight: unknown, height: unknown): number | null {
  const kg = measurement(weight, 0.1, 500), cm = measurement(height, 50, 300);
  return kg === null || cm === null ? null : Math.round(kg / (cm / 100) ** 2 * 10) / 10;
}

const dateText = (d: string) =>
  d.length === 10
    ? d
    : new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Johannesburg",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date(d));

const activityOptions = [
  "Walking",
  "Running / jogging",
  "Cycling",
  "Swimming",
  "Gym / strength training",
  "Dancing",
  "Yoga / stretching",
  "Sports",
  "Housework / gardening",
  "Other",
];

const hourOptions = Array.from(
  { length: 97 },
  (_, i) => i / 4
);

const minuteOptions = [
  5, 10, 15, 20, 25, 30, 40, 45,
  50, 60, 75, 90, 120, 150, 180, 240,
];

const waterOptions = [
  100, 150, 200, 250, 330,
  500, 750, 1000, 1500,
];

const qualityOptions = [
  "Very good",
  "Good",
  "Fair",
  "Poor",
  "Very poor",
];

const weekDays = (today: string) =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() - 6 + i);
    return d.toISOString().slice(0, 10);
  });

function WeeklyBars({
  dates,
  values,
  unit,
  color = "#047857",
}: {
  dates: string[];
  values: Map<string, number>;
  unit: string;
  color?: string;
}) {
  const maximum = Math.max(
    1,
    ...dates.map((d) => values.get(d) ?? 0)
  );

  return (
    <div aria-label="Last seven days">
      {dates.map((d) => {
        const value = values.get(d);

        return (
          <div key={d} style={{ margin: "11px 0" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 8,
                fontSize: 13,
              }}
            >
              <span>{d}</span>
              <b>
                {value === undefined
                  ? "Not logged"
                  : value + " " + unit}
              </b>
            </div>

            <div
              style={{
                background: "#e2e8f0",
                height: 10,
                borderRadius: 8,
                marginTop: 4,
              }}
            >
              <div
                style={{
                  background: color,
                  height: 10,
                  borderRadius: 8,
                  width:
                    ((value ?? 0) / maximum) * 100 + "%",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

type DashboardProps = {
  client: SupabaseClient;
  patient: Patient;
  onBack?: () => void;
  onWithdraw?: () => void;
  busy?: boolean;
  // Retained for compatibility with existing parent components.
  onConsultation?: (patient: Patient, kind: ConsultationKind) => void;
};
export default function PatientDashboard(props: DashboardProps) {
  return <PatientDashboardForPatient key={props.patient.id} {...props} />;
}
function PatientDashboardForPatient({
  client, patient, onBack, onWithdraw, busy: parentBusy = false,
}: DashboardProps) {
  const adult = patient.age >= 18 && !patient.guardian_name;
  const caregiverConsultation = patient.age >= 12 && patient.age <= 17 && Boolean(patient.guardian_name && patient.guardian_email && patient.relationship);
  const canConsult = adult || caregiverConsultation;

  const [screen, setScreen] =
    useState<Screen>("dashboard");

  const [history, setHistory] =
    useState<History | null>(null);

  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [ack, setAck] = useState(false);

  // Existing food scanner
  const [photo, setPhoto] = useState("");
  const [category, setCategory] = useState("Lunch");
  const [description, setDescription] = useState("");
  const [groups, setGroups] = useState<string[]>([]);
  const [calories, setCalories] = useState("");
  const [confidence, setConfidence] = useState("");
  const [aiConsent, setAiConsent] = useState(false);
  const [foodHint, setFoodHint] = useState("");
  const [portionGrams, setPortionGrams] = useState("");
  const [portionBasis, setPortionBasis] = useState("");
  const [portionConfidence, setPortionConfidence] = useState("");
  const [needsPortionConfirmation, setNeedsPortionConfirmation] = useState(false);
  const [portionConfirmed, setPortionConfirmed] = useState(false);
  const [nutrition, setNutrition] = useState<Nutrition>({});
  const [advice, setAdvice] = useState("");
  const [kind, setKind] = useState<ConsultationKind>("new_gp");
  const [planDraft, setPlanDraft] = useState<Record<string,string>>({});
  const [reportMonth, setReportMonth] = useState(() => dateToday().slice(0,7));

  // Sleep tracker
  const [day, setDay] = useState(dateToday);
  const [hours, setHours] = useState("");
  const [sleepQuality, setSleepQuality] = useState("");
  const [sleepEdited, setSleepEdited] = useState(false);

  // Water tracker
  const [water, setWater] = useState("");
  const [customWater, setCustomWater] = useState("");

  // Activity tracker
  const [activity, setActivity] = useState("");
  const [minutes, setMinutes] = useState("");
  const [customActivity, setCustomActivity] = useState("");
  const [customMinutes, setCustomMinutes] = useState("");

  // Adult measurements
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [lastTracker, setLastTracker] = useState("");
  const [heightEdited, setHeightEdited] = useState(false);

  // Stripe checkout (existing CalGPT payment ledger / API contract).
  type CheckoutStatus = {
    id?: string;
    status: "none" | "pending" | "paid" | "referred" | "expired";
    reference?: string;
    consentToken?: string;
    test?: boolean;
    kind?: ConsultationKind;
  };
  const [checkoutStatus, setCheckoutStatus] = useState<CheckoutStatus | null>(null);
  const [consultReason, setConsultReason] = useState("");
  const [clinicalConsent, setClinicalConsent] = useState(false);
  const requestIdRef = useRef("");
  const checkoutInFlight = useRef(false);
  const statusInFlight = useRef(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [startingPayment, setStartingPayment] = useState(false);

  async function checkoutHeaders() {
    const { data, error } = await client.auth.getSession();
    if (error || !data.session) throw Error("Please sign in again.");
    return { "Content-Type": "application/json", Authorization: "Bearer " + data.session.access_token };
  }

  async function fetchCheckoutStatus(id?: string): Promise<CheckoutStatus> {
    const params = new URLSearchParams({ patientId: patient.id });
    if (id) params.set("id", id);
    const response = await fetch("/api/stripe/create-checkout?" + params, {
      headers: await checkoutHeaders(),
      cache: "no-store",
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result || !["none", "pending", "paid", "referred", "expired"].includes(result.status)) {
      throw Error(result?.error || "Payment status unavailable (HTTP " + response.status + "). Check the Stripe API deployment.");
    }
    if (id && result.status === "none") {
      throw Error("Payment reference not found. If you paid, contact support before paying again.");
    }
    if (result.status !== "none" && typeof result.id !== "string") {
      throw Error("Invalid payment status response. Contact support before paying.");
    }
    return result as CheckoutStatus;
  }

  async function refreshCheckout(id?: string) {
    if (!canConsult || statusInFlight.current || checkoutInFlight.current) return;
    statusInFlight.current = true;
    setCheckingPayment(true);
    setCheckoutError("");
    setCheckoutStatus(null);
    try {
      setCheckoutStatus(await fetchCheckoutStatus(id));
    } catch (e) {
      setCheckoutError(e instanceof Error ? e.message : "Unable to verify payment status.");
    } finally {
      statusInFlight.current = false;
      setCheckingPayment(false);
    }
  }

  function returnReference() {
    const params = new URLSearchParams(window.location.search);
    return params.get("consultation_id") || undefined;
  }

  function createCheckoutRequestId(): string {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    if (typeof crypto === "undefined" || typeof crypto.getRandomValues !== "function") {
      throw Error("Secure checkout requires a modern browser. Open CalGPT in Chrome or Safari.");
    }
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, n => n.toString(16).padStart(2, "0")).join("");
    return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" +
      hex.slice(12, 16) + "-" + hex.slice(16, 20) + "-" + hex.slice(20);
  }

  async function startCheckout(resume = false) {
    if (checkoutInFlight.current || statusInFlight.current) return;
    setCheckoutError("");

    if (!canConsult) {
      setCheckoutError("Patient or registered caregiver access is required.");
      return;
    }
    if (locked) {
      setCheckoutError("Please wait for the current patient operation to finish.");
      return;
    }
    if (!resume && (!consultReason.trim() || !clinicalConsent)) {
      setCheckoutError("Enter the consultation reason and tick the consent checkbox before paying.");
      return;
    }

    checkoutInFlight.current = true;
    setStartingPayment(true);
    let submitted = false;
    let navigating = false;

    try {
      // Always verify the current server ledger before creating or resuming a checkout.
      const current = await fetchCheckoutStatus(
        returnReference() || (resume ? checkoutStatus?.id : undefined)
      );
      setCheckoutStatus(current);

      if (current.status === "paid" || current.status === "referred") {
        throw Error("Payment has already been confirmed. Do not pay again.");
      }
      if (current.status === "expired") {
        throw Error("This checkout has expired. Use Start new checkout.");
      }
      if (!resume && current.status === "pending") {
        throw Error("An existing checkout was found. Use Resume Stripe checkout.");
      }
      if (resume && (current.status !== "pending" || !current.id)) {
        throw Error("No pending checkout was found. Refresh payment status first.");
      }

      const id = resume ? current.id : requestIdRef.current || createCheckoutRequestId();
      if (!id) throw Error("Unable to create a consultation reference.");
      requestIdRef.current = id;

      const headers = await checkoutHeaders();
      submitted = true;
      const response = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers,
        body: JSON.stringify({
          patientId: patient.id,
          requestId: id,
          kind: resume ? current.kind || kind : kind,
          reason: consultReason.trim(),
          consent: clinicalConsent,
          caregiverAuthorisation: caregiverConsultation && clinicalConsent,
          resume,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || typeof result?.url !== "string") {
        throw Error(result?.error || "Unable to open Stripe Checkout (HTTP " + response.status + ").");
      }

      const url = new URL(result.url);
      if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com" || url.username || url.password) {
        throw Error("Invalid Stripe Checkout URL.");
      }
      window.location.assign(url.href);
      navigating = true;
    } catch (e) {
      const message = e instanceof Error ? e.message : "Checkout unavailable.";
      if (submitted) {
        // A session might exist even when the response failed. Never start
        // another payment without checking the server ledger first.
        try {
          setCheckoutStatus(await fetchCheckoutStatus(returnReference()));
          setCheckoutError(message);
        } catch {
          setCheckoutStatus(null);
          setCheckoutError(message + " Payment status could not be verified. If charged, contact support before retrying.");
        }
      } else {
        setCheckoutError(message);
      }
    } finally {
      if (!navigating) {
        checkoutInFlight.current = false;
        setStartingPayment(false);
      }
    }
  }

  function newConsultation() {
    const url = new URL(window.location.href);
    url.searchParams.delete("payment");
    url.searchParams.delete("consultation_id");
    window.history.replaceState(window.history.state, "", url);
    requestIdRef.current = "";
    setConsultReason("");
    setClinicalConsent(false);
    void refreshCheckout();
  }

  useEffect(() => {
    if (canConsult && returnReference()) {
      setScreen("consultation");
      void refreshCheckout(returnReference());
    }
    // The dashboard is keyed by patient ID.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient.id, canConsult]);

  const locked = busy || parentBusy;
  const diaryReady = history?.enabled === true;
  const diaryLocked = locked || !diaryReady;
  const today = dateToday();

  async function load() {
    const { data, error } = await client.rpc(
      "calgpt_dashboard_load_v1",
      { p_id: patient.id }
    );

    if (error || typeof data?.enabled !== "boolean") {
      throw Error("Could not load patient history. Check your connection or sign in again.");
    }

    setHistory(data as History);
  }

  useEffect(() => {
    let canceled = false;

    setHistory(null);
    setError("");

    client
      .rpc("calgpt_dashboard_load_v1", {
        p_id: patient.id,
      })
      .then(({ data, error }) => {
        if (canceled) return;

        if (
          error ||
          typeof data?.enabled !== "boolean"
        ) {
          setError(
            "Unable to load patient history. Retry; if it persists, check the dashboard RPC in Supabase."
          );
        } else {
          setHistory(data as History);
        }
      });

    return () => {
      canceled = true;
    };
  }, [client, patient.id]);

  async function run(fn: () => Promise<void>) {
    if (locked) return;

    setBusy(true);
    setError("");
    setStatus("");

    try {
      await fn();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to complete the action. Try again."
      );
    } finally {
      setBusy(false);
    }
  }

  function write(
    kind: string,
    data: Record<string, string | number>
  ) {
    return run(async () => {
      if (!diaryReady) throw Error("Enable the health diary before saving.");
      let saveNotice = "Saved successfully.";
      if (kind !== "meal") {
        setLastTracker(kind);
        if (typeof data.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data.date) || data.date > today)
          throw Error("Choose a valid date that is not in the future.");
        if (kind === "sleep" && (!sleepReady || measurement(data.hours, 0, 24) === null))
          throw Error("Select valid sleep hours.");
        if (kind === "activity" && (!activityReady || !String(data.activity || "").trim() || measurement(data.minutes, 1, 1440) === null || !Number.isInteger(data.minutes)))
          throw Error("Enter a valid activity and duration.");
        if (kind === "water" && (!waterReady || measurement(data.amount_ml, 1, 3000) === null || !Number.isInteger(data.amount_ml)))
          throw Error("Water logging is unavailable or the amount is invalid.");
        if (kind === "weight" && (!adult || !weightReady || measurement(data.weight, 0.1, 500) === null))
          throw Error("Enter a valid weight measurement.");
        if (kind === "weight" && data.height_cm !== "" && measurement(data.height_cm, 50, 300) === null)
          throw Error("Enter a valid height in centimetres.");
      }
      if (kind === "meal") {
        if (adult && needsPortionConfirmation && !portionConfirmed) throw Error("Confirm or correct the estimated serving before saving.");
        const { data: sessionData } =
          await client.auth.getSession();

        if (!sessionData.session) {
          throw Error("Sign in again.");
        }

        const reply = await fetch("/api/save-meal", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization:
              "Bearer " +
              sessionData.session.access_token,
          },
          body: JSON.stringify({
            patientId: patient.id,
            meal_type: data.category,
            visible_food: data.description,
            detected_groups: data.food_group,
            calories: adult ? data.calories : undefined,
            confidence,
            ...(adult ? { nutrition_estimates_v1: nutrition } : {}),
          }),
        });

        const result = await reply.json();

        if (!reply.ok || result.success !== true) {
          throw Error(
            result.error || "Unable to save meal."
          );
        }
        if (adult && Object.keys(nutrition).length) {
          const returned = readNutrition(result.data?.[0]?.nutrition_estimates_v1);
          if (nutritionKeys.some(k => nutrition[k] !== undefined && Math.abs((returned[k] ?? -9999) - nutrition[k]!) > 0.11))
            saveNotice = "Meal saved, but nutrient storage was not confirmed. Check the nutrition API and SQL update; do not save the same meal again.";
        }
      } else {
        const { data: saved, error } = await client.rpc(
          "calgpt_dashboard_log_v1",
          {
            p_id: patient.id,
            p_kind: kind,
            p_data: data,
          }
        );

        if (error || saved !== true) {
          throw Error(
            "Unable to save " + kind + ". No success has been confirmed." +
            (error?.code ? " Reference: " + error.code + "." : "")
          );
        }
      }

      if (kind === "sleep") saveNotice = "Sleep saved for " + data.date + ".";
      if (kind === "activity") saveNotice = "Activity added for " + data.date + ".";
      if (kind === "water") saveNotice = "Water intake added for " + data.date + ".";
      if (kind === "weight") saveNotice = "Measurement saved for " + data.date + ".";
      setStatus(saveNotice);

      if (kind === "meal") {
        setPhoto("");
        setDescription("");
        setGroups([]);
        setCalories("");
         setNutrition({});
         setAdvice("");
        setConfidence("");
        setAiConsent(false);
        setFoodHint(""); setPortionGrams(""); setPortionBasis(""); setPortionConfidence("");
        setNeedsPortionConfirmation(false); setPortionConfirmed(false);
      }

      // Sleep is an upsert: keep the saved selection available for correction.

      if (kind === "activity") {
        setActivity("");
        setMinutes("");
        setCustomActivity("");
        setCustomMinutes("");
      }

      if (kind === "water") {
        setWater("");
        setCustomWater("");
      }

      if (kind === "weight") {
        setWeight("");
        setHeightEdited(false);
      }

      try {
        await load();
      } catch {
        setError(
          "Entry was saved, but history could not refresh. Reload before trying again."
        );
      }
    });
  }

  // Reuse existing food camera and analysis endpoint

  async function choosePhoto(file?: File) {
    if (!file) return;

    await run(async () => {
      if (
        !file.type.startsWith("image/") ||
        file.size > 20 * 1024 * 1024
      ) {
        throw Error("Choose an image under 20 MB.");
      }

      setPhoto("");
      setDescription("");
      setGroups([]);
      setConfidence("");
      setCalories("");
         setNutrition({});
         setAdvice("");
      setAiConsent(false);
        setFoodHint(""); setPortionGrams(""); setPortionBasis(""); setPortionConfidence("");
        setNeedsPortionConfirmation(false); setPortionConfirmed(false);

      const url = URL.createObjectURL(file);

      try {
        const img = new Image();

        img.src = url;
        await img.decode();

        const ratio = Math.min(
          1,
          1000 / Math.max(img.width, img.height)
        );

        const canvas = document.createElement("canvas");

        canvas.width = Math.max(
          1,
          Math.round(img.width * ratio)
        );

        canvas.height = Math.max(
          1,
          Math.round(img.height * ratio)
        );

        const ctx = canvas.getContext("2d");

        if (!ctx) {
          throw Error("Unable to prepare image");
        }

        ctx.drawImage(
          img,
          0,
          0,
          canvas.width,
          canvas.height
        );

        setPhoto(
          canvas.toDataURL("image/jpeg", 0.75)
        );
      } finally {
        URL.revokeObjectURL(url);
      }
    });
  }

  function analyse() {
    return run(async () => {
      if (!diaryReady) throw Error("Enable the health diary before analysis.");
      if (!photo || !aiConsent) {
        throw Error(
          "Choose a meal photo and confirm analysis."
        );
      }

      const { data } = await client.auth.getSession();

      if (!data.session) {
        throw Error("Sign in again.");
      }

      if (adult && portionGrams.trim() && measurement(portionGrams, 1, 2000) === null) throw Error("Enter serving weight from 1 to 2000 g.");
      setNutrition({}); setCalories(""); setGroups([]); setConfidence(""); setAdvice("");
      setPortionBasis(""); setPortionConfidence(""); setNeedsPortionConfirmation(false); setPortionConfirmed(false);
      const res = await fetch("/api/analyze", {
        cache: "no-store",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization:
            "Bearer " + data.session.access_token,
        },
        body: JSON.stringify({
          patientId: patient.id,
          image: photo,
          ...(adult ? { food_hint: foodHint.trim(), portion_grams: portionGrams.trim() ? Number(portionGrams) : null } : {}),
        }),
      });

      const result = await res.json();

      if (
        !res.ok ||
        result.success !== true ||
        !Array.isArray(result.groups)
      ) {
        throw Error(
          result.error || "Food analysis unavailable."
        );
      }

      if (result.analysis_version !== "food-ai-v3") throw Error("Food AI server is an older version. Redeploy the matching analyze route and dashboard (food-ai-v3).");
      setPortionBasis(adult && typeof result.portion_basis === "string" ? result.portion_basis : "");
      setPortionConfidence(adult && typeof result.portion_confidence === "string" ? result.portion_confidence : "");
      setNeedsPortionConfirmation(adult && result.portion_confirmation_required === true);
      setGroups(result.groups.filter((g: unknown): g is string => typeof g === "string"));
      setNutrition(adult ? readNutrition(result.nutrition_estimates_v1) : {});
      setAdvice(adult && typeof result.portionAdvice === "string" ? result.portionAdvice.slice(0, 400) : "");
      setConfidence(result.confidence || "");

      if (adult) {
        setCalories(
          typeof result.calories === "number"
            ? String(result.calories)
            : ""
        );

        if (
          typeof result.description === "string" && result.description.trim()
        ) {
          setDescription(result.description);
        }
      }

      setStatus(
        result.confidence === "low" || result.groups.includes("Unclear")
          ? "Food identification uncertain. Enter the food name and serving weight, or take a clearer photo."
          : "Food identified. Check the estimated serving and nutrients before saving."
      );
    });
  }

  // Calculate dashboard statistics from real saved history

  const sleepReady = diaryReady && Array.isArray(history?.sleep);
  const activityReady = diaryReady && Array.isArray(history?.activity);
  const waterReady = diaryReady && Array.isArray(history?.water);
  const weightReady = adult && diaryReady && Array.isArray(history?.weights);
  // The archived enhanced tracker RPC returns these keys together. Older RPCs
  // silently ignore sleep quality, height and backdated weights, so do not
  // advertise those writes until the enhanced response is detected.
  const enhancedTrackers = waterReady && Array.isArray(history?.activity_daily);
  const meals = diaryReady && Array.isArray(history?.meals) ? history.meals : [];
  const sleep = sleepReady ? history!.sleep : [];
  const activities = activityReady ? history!.activity : [];
  const waters = waterReady ? history!.water : [];
  const weights = weightReady ? [...history!.weights].sort((a,b)=>b.log_date.localeCompare(a.log_date)) : [];
  const dates = weekDays(today);
  const sleepValues = new Map(sleep.map(r => [r.log_date, Number(r.hours)]));
  const actValues = new Map<string, number>();
  if (diaryReady && Array.isArray(history?.activity_daily)) {
    for (const r of history.activity_daily) actValues.set(r.log_date, Number(r.minutes));
  } else {
    for (const r of activities) actValues.set(r.log_date, (actValues.get(r.log_date) || 0) + Number(r.minutes));
  }

  const waterValues = new Map(
    waters.map((r) => [
      r.log_date,
      Number(r.amount_ml),
    ])
  );

  const weekSleep = dates.flatMap((d) =>
    sleepValues.has(d) ? [sleepValues.get(d)!] : []
  );

  const avg = weekSleep.length
    ? (
        weekSleep.reduce((a, b) => a + b, 0) /
        weekSleep.length
      ).toFixed(1)
    : "—";

  const weekActivity = dates.reduce(
    (sum, d) => sum + (actValues.get(d) ?? 0),
    0
  );

  const activityDays = dates.filter((d) =>
    actValues.has(d)
  ).length;

  const weekWater = dates.reduce(
    (sum, d) => sum + (waterValues.get(d) ?? 0),
    0
  );

  const waterDays = dates.filter((d) =>
    waterValues.has(d)
  ).length;

  const todayMeals = meals.filter(
    (m) => dateText(m.scan_date) === today
  );

  const monthlyMeals = meals.filter(m => dateText(m.scan_date).startsWith(reportMonth));
  const monthlySleep = sleep.filter(r => r.log_date.startsWith(reportMonth));
  const monthlyActivity = activities.filter(r => r.log_date.startsWith(reportMonth));
  const recentWeight = weights[0];
  const recordedHeight = adult && diaryReady
    ? (weights.map(w => measurement(w.height_cm, 50, 300)).find(v => v !== null)
       ?? measurement(history?.details?.height, 50, 300))
    : null;
  const recordedWeight = adult && diaryReady
    ? measurement(recentWeight?.weight ?? history?.details?.weight, 0.1, 500)
    : null;
  const latestBMI = adult && diaryReady
    ? (measurement(recentWeight?.bmi, 0.01, 2000) ?? bmiFrom(recordedWeight, recordedHeight))
    : null;
  const formHeight = heightEdited ? height : recordedHeight === null ? "" : String(recordedHeight);
  const bmiPreview = bmiFrom(weight, formHeight);
  const selectedSleep = sleep.find(r => r.log_date === day);
  // Change the common date without carrying a different day's sleep entry.
  function changeTrackerDay(value: string) {
    const saved = sleep.find(r => r.log_date === value);
    setDay(value);
    setHours(saved ? String(saved.hours) : "");
    setSleepQuality(saved?.quality || "");
    setSleepEdited(false);
    setStatus(""); setError(""); setLastTracker("");
  }
  const effectiveHours = !sleepEdited && selectedSleep ? String(selectedSleep.hours) : hours;
  const effectiveQuality = !sleepEdited && selectedSleep ? selectedSleep.quality || "" : sleepQuality;
  function editSleep(nextHours: string, nextQuality: string) {
    setSleepEdited(true); setHours(nextHours); setSleepQuality(nextQuality);
  }
  const monthCalorieEntries = monthlyMeals.filter(m => m.calories != null);
  const monthWeights = weights.filter(w=>dateText(w.log_date).startsWith(reportMonth));
  function nutritionSummary(rows: Meal[]) {
    return <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
      {nutritionKeys.map(k => {
        const values = rows.map(m => readNutrition(m.nutrition_estimates_v1)[k]).filter((v): v is number => v !== undefined);
        return <div key={k}><small>{nutritionLabels[k]}</small><p><b>{values.length ? (Math.round(values.reduce((a,b)=>a+b,0)*10)/10)+" g" : "Not recorded"}</b></p><small>{values.length}/{rows.length} meals with estimate</small></div>;
      })}
    </div>;
  }
  function trackerMessage(kind: string) {
    return lastTracker === kind && (error || status) ? (
      <p role={error ? "alert" : "status"} style={{color:error?"#a12622":"#047857",fontWeight:700}}>
        {error || status}
      </p>
    ) : null;
  }

  function mealList(rows: Meal[]) {
    return rows.length ? (
      rows.map((m) => (
        <div
          key={m.id}
          style={{
            padding: "10px 0",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          <strong>{m.category}</strong>
          {" · "}
          {dateText(m.scan_date)}

          <p style={{ margin: "5px 0" }}>
            {m.description}
          </p>

          <small>
            {m.food_group}

            {adult && m.calories != null
              ? " · " + m.calories + " kcal (estimated)"
              : ""}

            {m.confidence
              ? " · AI confidence: " + m.confidence
              : ""}
          </small>
          {adult && Object.keys(readNutrition(m.nutrition_estimates_v1)).length > 0 && <p style={{fontSize:13}}>
            {nutritionKeys.filter(k => readNutrition(m.nutrition_estimates_v1)[k] !== undefined).map(k =>
              nutritionLabels[k]+": "+readNutrition(m.nutrition_estimates_v1)[k]+" g").join(" · ")}
          </p>}
          {adult && m.advice && <p style={{fontSize:13}}>Photo estimates are approximate; review before relying on them.</p>}
        </div>
      ))
    ) : (
      <p>{diaryReady ? "No meals recorded." : "Enable the diary to view meal history."}</p>
    );
  }

  function sleepHistory() {
    return (
      <div style={card}>
        <h2>Weekly sleep tracker</h2>

        <p>
          Average recorded sleep:{" "}
          <b>
            {avg} {weekSleep.length ? "hours" : ""}
          </b>
          {" · "}
          {weekSleep.length}/7 days logged
        </p>

        <WeeklyBars
          dates={dates}
          values={sleepValues}
          unit="h"
          color="#6366f1"
        />

        <details>
          <summary>Sleep history</summary>

          {sleep.length ? (
            sleep.map((r) => (
              <p key={r.log_date}>
                {r.log_date} · {r.hours} h
                {r.quality ? " · " + r.quality : ""}
              </p>
            ))
          ) : (
            <p>No sleep recorded.</p>
          )}
        </details>
      </div>
    );
  }

  function activityHistory() {
    return (
      <div style={card}>
        <h2>Weekly activity tracker</h2>

        <p>
          <b>
            {activityDays
              ? weekActivity + " min"
              : "Not logged"}
          </b>
          {" · "}
          {activityDays}/7 days logged
        </p>

        <WeeklyBars
          dates={dates}
          values={actValues}
          unit="min"
        />

        <details>
          <summary>Activity history</summary>

          {activities.length ? (
            activities.map((a) => (
              <p key={a.id}>
                {a.log_date} · {a.activity} ·{" "}
                {a.minutes} min
              </p>
            ))
          ) : (
            <p>No activities recorded.</p>
          )}
        </details>
      </div>
    );
  }

  function waterHistory() {
    return (
      <div style={card}>
        <h2>Water intake tracker</h2>

        <p>
          Today:{" "}
          <b>
            {waterValues.has(today)
              ? waterValues.get(today) + " ml"
              : "Not logged"}
          </b>
        </p>

        <p>
          Last 7 days:{" "}
          {waterDays
            ? weekWater + " ml recorded"
            : "Not logged"}
          {" · "}
          {waterDays}/7 days logged
        </p>

        <WeeklyBars
          dates={dates}
          values={waterValues}
          unit="ml"
          color="#0284c7"
        />

        <details>
          <summary>Daily water history</summary>

          {waters.length ? (
            waters.map((w) => (
              <p key={w.log_date}>
                {w.log_date} · {w.amount_ml} ml
              </p>
            ))
          ) : (
            <p>No water recorded.</p>
          )}
        </details>
      </div>
    );
  }

  function weightHistory() {
    return (
      <div style={card}>
        <h2>Weight history</h2>

        {weights.length ? (
          <>
            <p>
              Latest recorded measurement:{" "}
              <b>{weights[0].weight} kg</b>
              {" · "}
              {dateText(weights[0].log_date)}
            </p>

            <details>
              <summary>
                All recent measurements
              </summary>

              {weights.map((w) => (
                <p key={w.id}>
                  {dateText(w.log_date)} · {w.weight} kg

                  {w.height_cm != null
                    ? " · " + w.height_cm + " cm"
                    : ""}

                  {w.bmi != null
                    ? " · BMI " +
                      Number(w.bmi).toFixed(1)
                    : ""}
                </p>
              ))}
            </details>
          </>
        ) : (
          <p>No measurements recorded.</p>
        )}
      </div>
    );
  }

  return (
    <section style={{ color: "#0f172a" }}>

      {/* PATIENT HEADER */}

      <div
        style={{
          ...card,
          background:
            "linear-gradient(135deg,#061115,#064e3b)",
          color: "white",
        }}
      >
        <small
          style={{
            color: "#bbf7d0",
            fontWeight: 800,
          }}
        >
          CalGPT ·{" "}
          {screen === "dashboard"
            ? "Home"
            : screen === "scanner"
            ? "Food AI"
            : screen === "ehr"
            ? "EHR"
            : screen === "report"
            ? "Reports"
              : screen === "planner" ? "Plan" : "Consultation"}
        </small>

        <h1
          style={{
            fontSize: 30,
            margin: "8px 0",
          }}
        >
          {patient.full_name}
        </h1>

        <p>
          {patient.age} years · {patient.gender}
        </p>

        <button
          type="button"
          style={{
            ...button,
            background: "#DCF9A3",
            color: "#153E37",
          }}
          disabled={locked || startingPayment || checkingPayment}
          onClick={() => {
            setScreen("consultation");
            if (canConsult) void refreshCheckout(returnReference() || checkoutStatus?.id);
          }}
        >
          Doctor consultation · R250
        </button>
      </div>

      {/* ORIGINAL NAVIGATION */}

      <nav
        style={{
          display: "grid",
          gridTemplateColumns:
            adult ? "repeat(5,minmax(0,1fr))" : "repeat(4,minmax(0,1fr))",
          gap: 5,
          marginBottom: 14,
        }}
        aria-label="Patient navigation"
      >
        {(
          [
            ["dashboard", "Home"],
            ["scanner", "📸 Food"],
            ["ehr", "EHR"],
            ...(adult ? [["planner", "Plan"] as const] : []),
            ["report", "Reports"],
          ] as const
        ).map(([id, name]) => (
          <button
            key={id}
            type="button"
            disabled={locked || startingPayment}
            onClick={() => setScreen(id)}
            aria-current={
              screen === id ? "page" : undefined
            }
            style={{
              ...secondary,
              padding: "12px 4px",
              fontSize: 13,
              background:
                screen === id
                  ? "#dcfce7"
                  : "#f1f5f9",
            }}
          >
            {name}
          </button>
        ))}
      </nav>

      {error && (
        <p role="alert" style={{ color: "#a12622" }}>
          {error}
        </p>
      )}

      {status && (
        <p role="status">{status}</p>
      )}

      {adult && screen === "planner" && (
        <div style={card}>
          <h2>Weekly meal planner</h2>
          <p>Plan regular meals using foods you enjoy. This is a general planning worksheet, not a prescribed diet. Consider allergies and medical advice.</p>
          <p>Draft only: entries are not saved to your EHR. The placeholder ideas come from the original planner; adapt them to your dietary preferences, allergies and clinician advice.</p>
          <button type="button" style={secondary} onClick={()=>setPlanDraft(old=>({...examplePlan,...old}))}>Fill empty meals with example ideas</button>
          {["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map(d => <details key={d} open>
            <summary style={{fontWeight:800,padding:"12px 0"}}>{d}</summary>
            {["Breakfast","Lunch","Dinner","Snack"].map(m => {
              const key=d+"-"+m;
              return <label key={key}>{m}<input style={input} value={planDraft[key]||""} placeholder={examplePlan[key] || "Enter meal idea"} maxLength={180} onChange={e=>setPlanDraft(old=>({...old,[key]:e.target.value}))}/></label>;
            })}
          </details>)}
          <button style={secondary} type="button" onClick={()=>window.print()}>Print / Save weekly plan</button>
        </div>
      )}
      {/* R250 DOCTOR CONSULTATION */}

      {screen === "planner" ? null : screen === "consultation" ? (
        <div style={card}>
          <h2>Virtual GP consultation</h2>

          <p>
            <b>R250</b> · Online consultation
          </p>

          <p>Patient: {patient.full_name}</p>
          {!canConsult ? (
            <p>A registered caregiver or adult patient account is required for payment.</p>
          ) : (
            <>
              {caregiverConsultation && <p>Caregiver-assisted booking for {patient.full_name}. The doctor will confirm applicable consent and confidentiality before providing care.</p>}
              {checkoutError && <p role="alert" style={{ color: "#a12622" }}>{checkoutError}</p>}
              {checkoutStatus?.status === "referred" ? (
                <div role="status">
                  <p><b>{checkoutStatus.test ? "Test payment and sandbox referral confirmed" : "Payment confirmed. Referral sent to CareScriber."}</b></p>
                  <p>Reference: {checkoutStatus.reference}</p>
                  {checkoutStatus.consentToken && <p>Consent code: {checkoutStatus.consentToken}</p>}
                  <p>A doctor still needs to accept your consultation.</p>
                  <button type="button" style={secondary} disabled={checkingPayment || startingPayment || locked} onClick={newConsultation}>Start a new consultation</button>
                </div>
              ) : checkoutStatus?.status === "paid" ? (
                <p role="status"><b>Payment confirmed.</b> CareScriber referral delivery is pending. Do not pay again.</p>
              ) : checkoutStatus?.status === "pending" ? (
                <>
                  <p role="status">Payment not yet confirmed. If you have already paid, refresh the status. Do not pay again.</p>
                  <button type="button" style={button} disabled={checkingPayment || startingPayment || locked} onClick={() => void startCheckout(true)}>{startingPayment ? "Opening Stripe…" : "Resume Stripe checkout"}</button>
                </>
              ) : checkoutStatus?.status === "expired" ? (
                <>
                  <p>Checkout expired. No successful payment has been confirmed.</p>
                  <button type="button" style={secondary} disabled={checkingPayment || startingPayment || locked} onClick={newConsultation}>Start new checkout</button>
                </>
              ) : (
                <>
                  <label>Consultation type
                    <select style={input} value={kind} disabled={startingPayment} onChange={e => setKind(e.target.value as ConsultationKind)}>
                      <option value="new_gp">New GP consultation</option>
                      <option value="prescription_review">{adult ? "Prescription consultation (including GLP-1 if clinically appropriate)" : "Medication review with a GP"}</option>
                      <option value="follow_up">GP follow-up</option>
                    </select>
                  </label>
                  <label>Reason for consultation
                    <textarea style={input} value={consultReason} maxLength={2000} disabled={startingPayment} onChange={e => setConsultReason(e.target.value)} placeholder="Briefly describe what you would like to discuss with the doctor." />
                  </label>
                  <label style={{ display: "flex", gap: 10, alignItems: "flex-start", margin: "12px 0" }}>
                    <input type="checkbox" checked={clinicalConsent} disabled={startingPayment} onChange={e => setClinicalConsent(e.target.checked)} />
                    <span>{caregiverConsultation ? "I am authorised to request this booking for the selected teen. I agree to share the minimum booking details with the clinical service and understand that the doctor will confirm the teen’s applicable clinical consent and confidentiality. R250 is the consultation fee, not a guarantee of a prescription." : "I request a virtual GP consultation and agree to share my patient details and consultation reason with the treating clinical service. I understand that R250 is the consultation fee and a prescription is not guaranteed."}</span>
                  </label>
                  <button
                    type="button"
                    style={{
                      ...button,
                      opacity: checkingPayment || startingPayment ? 0.6 : 1,
                      cursor: checkingPayment || startingPayment ? "wait" : "pointer",
                    }}
                    disabled={checkingPayment || startingPayment || locked || !clinicalConsent || !consultReason.trim()}
                    onClick={() => void startCheckout(false)}
                  >
                    {startingPayment ? "Opening Stripe…" : checkingPayment ? "Checking payment status…" : caregiverConsultation ? "Pay R250 as caregiver" : "Pay R250 via Stripe"}
                  </button>
                  <p style={{ fontSize: 13, textAlign: "center" }}>Secure Stripe Checkout · Payment is confirmed by the server.</p>
                  {checkingPayment && <p role="status">Checking existing payment status…</p>}
                </>
              )}
              <button type="button" style={secondary} disabled={checkingPayment || startingPayment || locked} onClick={() => void refreshCheckout(returnReference() || checkoutStatus?.id)}>Refresh payment / referral status</button>
            </>
          )}

          <button
            style={secondary}
            type="button"
            disabled={startingPayment}
            onClick={() => setScreen("dashboard")}
          >
            Return to dashboard
          </button>
        </div>
      ) : !history ? (
        <div style={card}>
          <p>
            {error
              ? "History not available"
              : "Loading patient history…"}
          </p>

          {error && (
            <button
              type="button"
              style={secondary}
              disabled={locked}
              onClick={() => void run(load)}
            >
              Retry
            </button>
          )}
        </div>
      ) : (
        <>
          {!diaryReady && <div style={card}>
          <h2>Enable health diary</h2><p>Navigation remains available. Saved history and data entry require your acknowledgement.</p>

          <p>
            Save meal descriptions, sleep, activity
            and water records for this selected
            patient. Meal photos are optional; AI
            analysis sends the photo to the food
            analysis service only after you confirm.
            No clinical consent or treatment is granted.
            {adult
              ? ""
              : " Only log shared wellbeing information; private clinical records are not opened to caregivers."}
          </p>

          <label>
            <input
              type="checkbox"
              checked={ack}
              onChange={(e) =>
                setAck(e.target.checked)
              }
            />
            {" "}
            I agree to use the health diary and
            have authority to share these records.
          </label>

          <button
            type="button"
            style={button}
            disabled={!ack || locked}
            onClick={() =>
              void run(async () => {
                const { data, error } =
                  await client.rpc(
                    "calgpt_dashboard_enable_v1",
                    {
                      p_id: patient.id,
                      p_accept: true,
                    }
                  );

                if (error || data !== true) {
                  throw Error(
                    "Unable to enable diary"
                  );
                }

                await load();
              })
            }
          >
            Open health diary
          </button>
        </div>}

          {/* HOME DASHBOARD */}

          {screen === "dashboard" && (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                }}
              >
                <div style={card}>
                  🥗 Meals today

                  <h2>{diaryReady ? todayMeals.length : "—"}</h2>

                  {adult &&
                    todayMeals.some(
                      (m) => m.calories != null
                    ) && (
                      <small>
                        {todayMeals.reduce(
                          (sum, m) =>
                            sum +
                            Number(m.calories || 0),
                          0
                        )}{" "}
                        kcal estimated from recorded meals
                      </small>
                    )}
                </div>

                <div style={card}>
                  🌙 Weekly sleep

                  <h2>
                    {weekSleep.length
                      ? avg + " h"
                      : "—"}
                  </h2>
                </div>

                <div style={card}>
                  🏃 Weekly activity

                  <h2>
                    {activityDays
                      ? weekActivity + " min"
                      : "—"}
                  </h2>

                  <small>
                    {activityDays} days logged
                  </small>
                </div>

                <div style={card}>
                  💧 Water today

                  <h2>
                    {waterValues.has(today)
                      ? waterValues.get(today) + " ml"
                      : "—"}
                  </h2>
                </div>
              </div>

              {adult && (
                <div style={card}>
                  ⚖️ Latest recorded weight

                  <h2>
                    {weights.length
                      ? weights[0].weight + " kg"
                      : "—"}
                  </h2>

                  {weights.length > 0 && (
                    <small>
                      {dateText(weights[0].log_date)}
                    </small>
                  )}

                  <button
                    type="button"
                    style={secondary}
                    onClick={() => setScreen("ehr")}
                  >
                    Record measurement
                  </button>
                </div>
              )}

              <div style={card}>
                <h2>Meal Photo Scanner</h2>

                <button
                  type="button"
                  style={button}
                  onClick={() =>
                    setScreen("scanner")
                  }
                >
                  📸 Take a picture of food
                </button>

                <button
                  type="button"
                  style={secondary}
                  onClick={() => setScreen("ehr")}
                >
                  Log sleep, activity, water
                  {adult ? " & measurements" : ""}
                </button>
              </div>

              <div style={card}>
                <h2>Today's food diary</h2>
                {mealList(todayMeals)}
              </div>
            </>
          )}

          {/* EXISTING FOOD CAMERA AND ANALYSER */}

          {screen === "scanner" && (
            <>
              <fieldset disabled={diaryLocked} style={{...card,minWidth:0}}> 
                <h2>Meal Photo Scanner</h2>

                <label>
                  Meal category

                  <select
                    style={input}
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value)
                    }
                  >
                    {[
                      "Breakfast",
                      "Lunch",
                      "Dinner",
                      "Snack",
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Take a photo

                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    style={input}
                    disabled={locked}
                    onChange={(e) =>
                      void choosePhoto(
                        e.target.files?.[0]
                      )
                    }
                  />
                </label>

                <label>
                  Upload photo

                  <input
                    type="file"
                    accept="image/*"
                    style={input}
                    disabled={locked}
                    onChange={(e) =>
                      void choosePhoto(
                        e.target.files?.[0]
                      )
                    }
                  />
                </label>

                {photo && (
                  <>
                    <img
                      src={photo}
                      alt="Selected meal"
                      style={{
                        width: "100%",
                        maxHeight: 300,
                        objectFit: "contain",
                        borderRadius: 16,
                      }}
                    />

                    <label>
                      <input
                        type="checkbox"
                        checked={aiConsent}
                        onChange={(e) =>
                          setAiConsent(
                            e.target.checked
                          )
                        }
                      />
                      {" "}
                      Send this food-only photo for
                      AI food identification{adult ? " and estimated nutrition" : ""}.
                      No people or personal documents.
                    </label>

                    {adult && <div>
                      <label>Food name (optional, if photo is unclear)
                        <input style={input} maxLength={100} disabled={locked} value={foodHint} placeholder="e.g. potato crisps" onChange={e=>{setFoodHint(e.target.value); setNutrition({}); setCalories(""); setPortionBasis(""); setPortionConfidence(""); setNeedsPortionConfirmation(false); setPortionConfirmed(false); setAdvice(""); setConfidence(""); setGroups([]);}} />
                      </label>
                      <label>Amount eaten in grams (optional)
                        <input style={input} type="number" min="1" max="2000" step="0.1" disabled={locked} value={portionGrams} placeholder="e.g. 30" onChange={e=>{setPortionGrams(e.target.value); setNutrition({}); setCalories(""); setPortionBasis(""); setPortionConfidence(""); setNeedsPortionConfirmation(false); setPortionConfirmed(false); setAdvice(""); setConfidence(""); setGroups([]);}} />
                      </label>
                      <small>Only enter food information, not personal details. If the amount is unknown, AI may show a reference serving for review.</small>
                    </div>}
                    <button
                      type="button"
                      style={button}
                      disabled={locked || !aiConsent}
                      onClick={() => void analyse()}
                    >
                      Analyse photo
                    </button>

                    <button
                      type="button"
                      style={secondary}
                      disabled={locked}
                      onClick={() => {
                        setPhoto("");
                        setGroups([]);
                        setConfidence("");
                        setCalories("");
         setNutrition({});
         setAdvice("");
                        setAiConsent(false);
        setFoodHint(""); setPortionGrams(""); setPortionBasis(""); setPortionConfidence("");
        setNeedsPortionConfirmation(false); setPortionConfirmed(false);
                      }}
                    >
                      Remove photo
                    </button>
                  </>
                )}

                <p>
                  <b>Detected food groups:</b>{" "}
                  {groups.join(", ") ||
                    "Not analysed"}
                </p>

                {adult && <div>
                  <h3>Estimated nutritional breakdown</h3>
                  <small>Food AI v3</small>
                  <p>Values refer to the stated serving, not automatically the full package or the amount eaten.</p>
                  {portionBasis && <p><b>Serving basis:</b> {portionBasis}</p>}
                  {portionConfidence && <p>Serving confidence: {portionConfidence}</p>}
                  {advice && <p>{advice}</p>}
                  {nutritionKeys.map(k => <label key={k}>{nutritionLabels[k]} (g)
                    <input style={input} type="number" min="0" max="5000" step="0.1"
                      value={nutrition[k] ?? ""} onChange={e=>{
                        setPortionConfirmed(false); const value=e.target.value; const n=Number(value);
                        setNutrition(old=>{const next={...old}; if(value==="" || !Number.isFinite(n) || n<0 || n>5000) delete next[k]; else next[k]=n; return next;});
                      }}/>
                  </label>)}
                </div>}
                {confidence && (
                  <p>
                    Food identification confidence: {confidence}
                  </p>
                )}

                <label>
                  Describe the food

                  <textarea
                    style={input}
                    maxLength={500}
                    value={description}
                    onChange={(e) =>
                      { setDescription(e.target.value); setPortionConfirmed(false); }
                    }
                  />
                </label>

                {adult && (
                  <label>
                    Optional calorie estimate
                    (AI approximation; edit if needed)

                    <input
                      style={input}
                      type="number"
                      min="0"
                      max="20000"
                      value={calories}
                      onChange={(e) =>
                        { setCalories(e.target.value); setPortionConfirmed(false); }
                      }
                    />
                  </label>
                )}

                {adult && needsPortionConfirmation && <label style={{display:"block", margin:"12px 0"}}>
                  <input type="checkbox" checked={portionConfirmed} disabled={locked} onChange={e=>setPortionConfirmed(e.target.checked)} />{" "}
                  I have checked the serving and nutrition values against the amount I actually ate, and corrected them if needed.
                </label>}
                <button
                  type="button"
                  style={button}
                  disabled={locked || !description.trim() || (adult && needsPortionConfirmation && !portionConfirmed)}
                  onClick={() =>
                    void write("meal", {
                      category,
                      description,
                      food_group: groups.join(", "),
                      calories: adult ? calories : "",
                    })
                  }
                >
                  Save to meal history
                </button>
              </fieldset>

              <div style={card}>
                <h2>
                  Daily food diary and meal history
                </h2>

                {mealList(meals)}
              </div>
            </>
          )}

          {screen === "dashboard" && adult && <div style={card}>
            <h2>BMI and nutritional overview</h2>
            <p>Latest recorded BMI: <b>{latestBMI === null ? "Not recorded" : Number(latestBMI).toFixed(1)}</b></p>
            {diaryReady ? nutritionSummary(todayMeals) : <p>Enable the diary to view recorded nutrition.</p>}
            <button type="button" style={secondary} onClick={()=>setScreen("planner")}>Weekly meal planner</button>
          </div>}
          {/* PATIENT EHR: entry first, history below; each tracker independent. */}
          {screen === "ehr" && (
            <>
              <div style={card}>
                <h2 style={{marginTop:0}}>Patient EHR</h2>
                <p><b>{patient.full_name}</b> · {patient.age} years · {patient.gender}</p>
                {adult && <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8}}>
                  {[["Height",recordedHeight===null?"—":recordedHeight+" cm"],["Weight",recordedWeight===null?"—":recordedWeight+" kg"],["BMI",latestBMI===null?"—":latestBMI.toFixed(1)]].map(([label,value])=>
                    <div key={label} style={{background:"#f0fdf4",borderRadius:12,padding:10,minWidth:0}}>
                      <small>{label}</small><p style={{margin:"5px 0",fontWeight:800,fontSize:18}}>{value}</p>
                    </div>
                  )}
                </div>}
                <p>Record your daily measurements and wellbeing below. {adult ? "BMI is calculated from recorded height and weight." : "Caregivers can record shared sleep, activity and water."}</p>
                <label>Update date
                  <input type="date" max={today} required style={input} value={day} disabled={locked} onChange={e=>changeTrackerDay(e.target.value)}/>
                </label>
                <small>Sleep replaces the selected day's record. Activity and water add entries.</small>
                {!diaryReady && <p role="note">Accept the health diary acknowledgement above to save updates.</p>}
                {diaryReady && !enhancedTrackers && <p role="note" style={{color:"#854d0e"}}>
                  Some enhanced tracker fields are unavailable in the installed database. Existing sleep and activity can still be saved. Install or verify the tracker migration for water, height, sleep quality and backdated weight.
                </p>}
              </div>

              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,280px),1fr))",gap:12,alignItems:"start"}}>
                {adult && <form style={card} onSubmit={e=>{
                  e.preventDefault();
                  if (!weightReady || (!enhancedTrackers && day!==today)) return;
                  void write("weight",{date:day,weight:Number(weight),height_cm:enhancedTrackers?formHeight:""});
                }}>
                  <h2 style={{marginTop:0}}>⚖️ Height, weight &amp; BMI</h2>
                  <fieldset disabled={diaryLocked || !weightReady || (!enhancedTrackers && day!==today)} style={{border:0,padding:0,margin:0,minWidth:0}}>
                    <label>Weight (kg)
                      <input style={input} type="number" min="0.1" max="500" step="0.1" required value={weight} placeholder={recordedWeight===null?"Enter measured weight":String(recordedWeight)} onChange={e=>setWeight(e.target.value)}/>
                    </label>
                    <label>Height (cm)
                      <input style={input} type="number" min="50" max="300" step="0.1" value={formHeight} disabled={!enhancedTrackers} placeholder="Enter measured height" onChange={e=>{setHeightEdited(true);setHeight(e.target.value)}}/>
                    </label>
                    <p><b>BMI preview: {enhancedTrackers && bmiPreview!==null ? bmiPreview.toFixed(1) : "—"}</b></p>
                    <button type="submit" style={button} disabled={!weight.trim() || measurement(weight,0.1,500)===null || (enhancedTrackers && formHeight!=="" && measurement(formHeight,50,300)===null)}>Save measurement</button>
                  </fieldset>
                  {!weightReady && diaryReady && <p>Measurement history is unavailable. Check the dashboard RPC.</p>}
                  {weightReady && !enhancedTrackers && <p>Legacy weight recording is available for today only. Height and saved BMI require the tracker migration.</p>}
                  {trackerMessage("weight")}
                </form>}

                <form style={card} onSubmit={e=>{
                  e.preventDefault();
                  if (!sleepReady || effectiveHours==="") return;
                  void write("sleep",{date:day,hours:Number(effectiveHours),quality:enhancedTrackers?effectiveQuality:""});
                }}>
                  <h2 style={{marginTop:0}}>🌙 Sleep update</h2>
                  <fieldset disabled={diaryLocked || !sleepReady} style={{border:0,padding:0,margin:0,minWidth:0}}>
                    <label>Hours slept
                      <select style={input} required value={effectiveHours} onChange={e=>editSleep(e.target.value,effectiveQuality)}>
                        <option value="">Select hours</option>
                        {hourOptions.map(h=><option key={h} value={h}>{h} hours</option>)}
                        {effectiveHours!=="" && !hourOptions.includes(Number(effectiveHours)) && <option value={effectiveHours}>{effectiveHours} hours (recorded)</option>}
                      </select>
                    </label>
                    <label>Sleep quality
                      <select style={input} disabled={!enhancedTrackers} value={effectiveQuality} onChange={e=>editSleep(effectiveHours,e.target.value)}>
                        <option value="">Not specified</option>
                        {qualityOptions.map(q=><option key={q}>{q}</option>)}
                      </select>
                    </label>
                    {selectedSleep && <small>Recorded: {selectedSleep.hours} hours{selectedSleep.quality?" · "+selectedSleep.quality:""}. Save to correct this day.</small>}
                    <button type="submit" style={button} disabled={effectiveHours===""}>{selectedSleep?"Update sleep":"Save sleep"}</button>
                  </fieldset>
                  {!sleepReady && diaryReady && <p>Sleep history is unavailable. Check the dashboard RPC.</p>}
                  {trackerMessage("sleep")}
                </form>

                <form style={card} onSubmit={e=>{
                  e.preventDefault();
                  if (!activityReady) return;
                  void write("activity",{date:day,activity:activity==="Other"?customActivity.trim():activity,minutes:Number(minutes==="custom"?customMinutes:minutes)});
                }}>
                  <h2 style={{marginTop:0}}>🏃 Activity update</h2>
                  <fieldset disabled={diaryLocked || !activityReady} style={{border:0,padding:0,margin:0,minWidth:0}}>
                    <label>Activity type
                      <select style={input} required value={activity} onChange={e=>setActivity(e.target.value)}>
                        <option value="">Select activity</option>
                        {activityOptions.map(a=><option key={a}>{a}</option>)}
                      </select>
                    </label>
                    {activity==="Other" && <label>Describe activity<input style={input} required maxLength={120} value={customActivity} onChange={e=>setCustomActivity(e.target.value)}/></label>}
                    <label>Duration
                      <select style={input} required value={minutes} onChange={e=>setMinutes(e.target.value)}>
                        <option value="">Select duration</option>
                        {minuteOptions.map(m=><option key={m} value={m}>{m} minutes</option>)}
                        <option value="custom">Other duration</option>
                      </select>
                    </label>
                    {minutes==="custom" && <label>Minutes<input style={input} type="number" required min="1" max="1440" step="1" value={customMinutes} onChange={e=>setCustomMinutes(e.target.value)}/></label>}
                    <p>Recorded for selected day: <b>{actValues.has(day)?actValues.get(day)+" min":"Not logged"}</b></p>
                    <button type="submit" style={button} disabled={!activity||!minutes||(activity==="Other"&&!customActivity.trim())||(minutes==="custom"&&measurement(customMinutes,1,1440)===null)}>Save activity</button>
                  </fieldset>
                  {!activityReady && diaryReady && <p>Activity history is unavailable. Check the dashboard RPC.</p>}
                  {trackerMessage("activity")}
                </form>

                <form style={card} onSubmit={e=>{
                  e.preventDefault();
                  if (!waterReady) return;
                  void write("water",{date:day,amount_ml:Number(water==="custom"?customWater:water)});
                }}>
                  <h2 style={{marginTop:0}}>💧 Water intake</h2>
                  <fieldset disabled={diaryLocked || !waterReady} style={{border:0,padding:0,margin:0,minWidth:0}}>
                    <label>Amount consumed
                      <select style={input} required value={water} onChange={e=>setWater(e.target.value)}>
                        <option value="">Select water amount</option>
                        {waterOptions.map(m=><option key={m} value={m}>{m} ml</option>)}
                        <option value="custom">Other amount</option>
                      </select>
                    </label>
                    {water==="custom" && <label>Amount (ml)<input style={input} type="number" min="1" max="3000" step="1" required value={customWater} onChange={e=>setCustomWater(e.target.value)}/></label>}
                    <p>Recorded for selected day: <b>{waterValues.has(day)?waterValues.get(day)+" ml":"Not logged"}</b></p>
                    <button type="submit" style={button} disabled={!water||(water==="custom"&&measurement(customWater,1,3000)===null)}>Save water intake</button>
                  </fieldset>
                  {!waterReady && diaryReady && <p role="note">Water logging requires the existing tracker migration. Other trackers remain available.</p>}
                  {trackerMessage("water")}
                </form>
              </div>

              <h2>Tracking history</h2>
              {sleepReady && sleepHistory()}
              {activityReady && activityHistory()}
              {waterReady && waterHistory()}
              {weightReady && weightHistory()}
              <div style={card}>
                <h2>Patient details</h2>
                <p><b>Name:</b> {patient.full_name}</p>
                <p><b>DOB:</b> {patient.dob}</p>
                <p><b>{adult?"Mobile":"Caregiver mobile"}:</b> {patient.dial_code} {patient.mobile}</p>
                <p><b>Address:</b> {patient.address || "Not recorded"}, {patient.country}</p>
                {patient.guardian_name && <p><b>Caregiver:</b> {patient.guardian_name} · {patient.relationship}</p>}
              </div>
              {adult && diaryReady && <div style={card}>
                <h2>Medical and lifestyle history</h2>
                <p>Previously recorded enrolment information (read-only here). Use the update forms above for daily tracking.</p>
                {Object.entries(history?.details || {}).filter(([key])=>!["height","weight"].includes(key)).map(([k,v])=><p key={k}><b>{k.replace(/_/g," ")}:</b> {v ?? "Not recorded"}</p>)}
                {!Object.keys(history?.details || {}).length && <p>No enrolment history recorded.</p>}
              </div>}
            </>
          )}

          {/* PATIENT REPORTS */}

          {screen === "report" && (
            <>
              <div style={card}>
                <h2>Monthly patient progress report</h2>
                <label>Report month<input style={input} type="month" max={today.slice(0,7)} value={reportMonth} onChange={e=>setReportMonth(e.target.value)}/></label>
                <p>{patient.full_name} · {reportMonth}</p>
                <small>Based on available recent records (up to 100 per history category); older entries may be missing. Weekly charts below show the latest seven days.</small>
                {adult && <><p>Latest BMI: {latestBMI === null ? "Not recorded" : Number(latestBMI).toFixed(1)}</p><p>Recorded calorie estimates: {monthCalorieEntries.length ? monthCalorieEntries.reduce((sum,m)=>sum+Number(m.calories),0)+" kcal across "+monthCalorieEntries.length+" meals" : "Not recorded"}</p><p>Weight measurements in selected month: {monthWeights.length}</p><h3>Monthly recorded nutrient estimates</h3>{nutritionSummary(monthlyMeals)}</>}

                <p>
                  Meals recorded: {diaryReady ? monthlyMeals.length : "Not available"}
                </p>

                <p>
                  Sleep entries: {diaryReady ? monthlySleep.length : "Not available"}
                </p>

                <p>
                  Activity entries: {diaryReady ? monthlyActivity.length : "Not available"}
                </p>

                <p>
                  Average recorded sleep
                  (last seven days):{" "}
                  {avg}{" "}
                  {weekSleep.length ? "hours" : ""}
                </p>

                <button
                  type="button"
                  style={secondary}
                  onClick={() => window.print()}
                >
                  Print report
                </button>
              </div>

              {sleepReady && sleepHistory()}
              {activityReady && activityHistory()}
              {waterReady && waterHistory()}
              {weightReady && weightHistory()}

              <div style={card}>
                <h2>Meal history for selected month</h2>
                {mealList(monthlyMeals)}
              </div>
            </>
          )}
        </>
      )}

      {onBack && (
        <button
          type="button"
          style={secondary}
          disabled={locked || startingPayment}
          onClick={onBack}
        >
          Switch patient
        </button>
      )}

      {onWithdraw && (
        <button
          type="button"
          style={secondary}
          disabled={locked}
          onClick={onWithdraw}
        >
          Withdraw caregiver access
        </button>
      )}
    </section>
  );
}
