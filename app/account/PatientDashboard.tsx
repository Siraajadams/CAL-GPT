"use client";

import { useEffect, useState, type CSSProperties } from "react";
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

const dateToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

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
  // Optional integration with the parent's VERIFIED live clinical workflow.
  // No payment/session/referral is created by this dashboard itself.
  onConsultation?: (patient: Patient, kind: ConsultationKind) => void;
};
export default function PatientDashboard(props: DashboardProps) {
  return <PatientDashboardForPatient key={props.patient.id} {...props} />;
}
function PatientDashboardForPatient({
  client, patient, onBack, onWithdraw, busy: parentBusy = false, onConsultation,
}: DashboardProps) {
  const adult = patient.age >= 18 && !patient.guardian_name;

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
  const [nutrition, setNutrition] = useState<Nutrition>({});
  const [advice, setAdvice] = useState("");
  const [kind, setKind] = useState<ConsultationKind>("new_gp");
  const [planDraft, setPlanDraft] = useState<Record<string,string>>({});
  const [reportMonth, setReportMonth] = useState(() => dateToday().slice(0,7));

  // Sleep tracker
  const [day, setDay] = useState(dateToday);
  const [hours, setHours] = useState("");
  const [sleepQuality, setSleepQuality] = useState("");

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

  const [consult, setConsult] = useState<{
    status: string;
    id?: string;
  } | null>(null);

  async function consultation(
    action: "status" | "request" | "cancel"
  ) {
    const { data, error } = await client.rpc(
      "calgpt_dashboard_consult_v1",
      {
        p_id: patient.id,
        p_action: action,
      }
    );

    if (error || !data?.status) {
      throw Error(
        "Could not update consultation request."
      );
    }

    setConsult(data);
  }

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
      throw Error("Could not load patient history.");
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
            "Unable to load history. Install the dashboard SQL migration and try again."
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
      if (kind === "meal") {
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
            "Unable to save " +
              kind +
              ". No success has been confirmed."
          );
        }
      }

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
      }

      if (kind === "sleep") {
        setHours("");
        setSleepQuality("");
      }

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

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization:
            "Bearer " + data.session.access_token,
        },
        body: JSON.stringify({
          patientId: patient.id,
          image: photo,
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

      setGroups(result.groups.filter((g: unknown): g is string => typeof g === "string"));
      setNutrition(adult ? readNutrition(result.nutrition_estimates_v1) : {});
      setAdvice(adult && typeof result.portionAdvice === "string" ?
        "Photo estimates are approximate. Review the food and portion before saving." : "");
      setConfidence(result.confidence || "");

      if (adult) {
        setCalories(
          typeof result.calories === "number"
            ? String(result.calories)
            : ""
        );

        if (
          !description.trim() &&
          typeof result.description === "string"
        ) {
          setDescription(result.description);
        }
      }

      setStatus(
        "Food groups identified. Add or correct the meal description before saving."
      );
    });
  }

  // Calculate dashboard statistics from real saved history

  const meals = diaryReady ? history?.meals || [] : [];
  const sleep = diaryReady ? history?.sleep || [] : [];
  const activities = diaryReady ? history?.activity || [] : [];
  const waters = diaryReady ? history?.water || [] : [];
  const weights = adult && diaryReady ? history?.weights || [] : [];

  const dates = weekDays(today);

  const sleepValues = new Map(
    sleep.map((r) => [r.log_date, Number(r.hours)])
  );

  const actValues = new Map(
    (diaryReady ? history?.activity_daily || [] : []).map((r) => [
      r.log_date,
      Number(r.minutes),
    ])
  );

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
  const recordedHeight=Number(history?.details?.height);
  const recordedWeight=Number(recentWeight?.weight ?? history?.details?.weight);
  const latestBMI = recentWeight?.bmi ?? (adult && recordedHeight >= 50 && recordedHeight <= 300 && recordedWeight > 0 ? recordedWeight / ((recordedHeight/100)**2) : null);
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
  const trackerReady =
    diaryReady && Array.isArray(history?.water) &&
    Array.isArray(history?.activity_daily);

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

  function dateField() {
    return (
      <label>
        Date

        <input
          style={input}
          type="date"
          max={today}
          required
          value={day}
          onChange={(e) => setDay(e.target.value)}
        />
      </label>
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
          disabled={locked}
          onClick={() => {
            setScreen("consultation");
            void run(() => consultation("status"));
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
            disabled={locked}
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
          <label>Consultation type
            <select style={input} value={kind} onChange={e=>setKind(e.target.value as ConsultationKind)}>
              <option value="new_gp">New GP consultation</option>
              <option value="prescription_review">Prescription consultation (including GLP-1 if clinically appropriate)</option>
              <option value="follow_up">GP follow-up</option>
            </select>
          </label>
          {onConsultation ? (
            <button type="button" style={button} disabled={locked} onClick={()=>onConsultation(patient,kind)}>Continue to clinical consultation</button>
          ) : (
            <p role="note"><b>Online booking and payment are not connected.</b> No payment will be taken from this screen.</p>
          )}

          <p>
            The optional request below sends an administrative request to
            CalGPT's consultation queue. It is not
            consent to treatment, a confirmed
            appointment, or a payment. Clinical
            consent and Stripe checkout remain in
            the existing clinical workflow.
          </p>

          {consult?.status ===
          "awaiting_clinical_workflow" ? (
            <>
              <p role="status">
                <b>
                  Request received in CalGPT queue.
                </b>
                {" "}
                Awaiting connection to the clinical
                service. No payment has been taken.
              </p>

              <small>Reference: {consult.id}</small>

              <button
                type="button"
                style={secondary}
                disabled={locked}
                onClick={() =>
                  void run(() =>
                    consultation("cancel")
                  )
                }
              >
                Cancel request
              </button>
            </>
          ) : (
            <button
              type="button"
              style={button}
              disabled={locked || !consult}
              onClick={() =>
                void run(() => consultation("request"))
              }
            >
              Send administrative request (no booking or payment)
            </button>
          )}

          <button
            style={secondary}
            type="button"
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
                      AI food-group identification.
                      No people or personal documents.
                    </label>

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
                  <p>Optional photo estimates; if unavailable, leave blank.</p>
                  {nutritionKeys.map(k => <label key={k}>{nutritionLabels[k]} (g)
                    <input style={input} type="number" min="0" max="5000" step="0.1"
                      value={nutrition[k] ?? ""} onChange={e=>{
                        const value=e.target.value; const n=Number(value);
                        setNutrition(old=>{const next={...old}; if(value==="" || !Number.isFinite(n) || n<0 || n>5000) delete next[k]; else next[k]=n; return next;});
                      }}/>
                  </label>)}
                  {advice && <p>{advice}</p>}
                </div>}
                {confidence && (
                  <p>
                    AI confidence: {confidence}
                  </p>
                )}

                <label>
                  Describe the food

                  <textarea
                    style={input}
                    maxLength={500}
                    value={description}
                    onChange={(e) =>
                      setDescription(e.target.value)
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
                        setCalories(e.target.value)
                      }
                    />
                  </label>
                )}

                <button
                  type="button"
                  style={button}
                  disabled={
                    locked || !description.trim()
                  }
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
          {/* PATIENT EHR */}

          {screen === "ehr" && (
            <>
              <div style={card}>
                <h2>Patient EHR</h2>

                <p>
                  <b>Name:</b> {patient.full_name}
                </p>

                <p>
                  <b>DOB:</b> {patient.dob}
                </p>

                <p>
                  <b>
                    {adult
                      ? "Mobile"
                      : "Caregiver mobile"}
                    :
                  </b>{" "}
                  {patient.dial_code} {patient.mobile}
                </p>

                <p>
                  <b>Address:</b>{" "}
                  {patient.address || "Not recorded"},
                  {" "}
                  {patient.country}
                </p>

                {patient.guardian_name && (
                  <p>
                    <b>Caregiver:</b>{" "}
                    {patient.guardian_name} ·{" "}
                    {patient.relationship}
                  </p>
                )}
              </div>

              {adult && (
                <div style={card}>
                  <h2>Medical and lifestyle history</h2>

                  {Object.entries(
                    diaryReady ? history?.details || {} : {}
                  ).map(([k, v]) => (
                    <p key={k}>
                      <b>
                        {k.replace(/_/g, " ")}:
                      </b>{" "}
                      {v ?? "Not recorded"}
                    </p>
                  ))}
                </div>
              )}

              {!trackerReady ? (
                <div style={card}>
                  <p>
                    {diaryReady ? "Tracker data unavailable. Check the installed tracker SQL migration." : "Enable the diary to view and record tracking history."}
                  </p>
                </div>
              ) : (
                <>

                  {/* SLEEP TRACKER */}

                  {sleepHistory()}

                  <form
                    style={card}
                    onSubmit={(e) => {
                      e.preventDefault();

                      void write("sleep", {
                        date: day,
                        hours: Number(hours),
                        quality: sleepQuality,
                      });
                    }}
                  >
                    <h2>🌙 Add sleep update</h2>

                    {dateField()}

                    <label>
                      Hours slept

                      <select
                        style={input}
                        required
                        value={hours}
                        onChange={(e) =>
                          setHours(e.target.value)
                        }
                      >
                        <option value="">
                          Select hours
                        </option>

                        {hourOptions.map((h) => (
                          <option key={h} value={h}>
                            {h} hours
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Sleep quality

                      <select
                        style={input}
                        value={sleepQuality}
                        onChange={(e) =>
                          setSleepQuality(
                            e.target.value
                          )
                        }
                      >
                        <option value="">
                          Not specified
                        </option>

                        {qualityOptions.map((q) => (
                          <option key={q}>{q}</option>
                        ))}
                      </select>
                    </label>

                    <button
                      type="submit"
                      style={button}
                      disabled={
                        locked || hours === ""
                      }
                    >
                      Save sleep
                    </button>
                  </form>

                  {/* WEEKLY ACTIVITY TRACKER */}

                  {activityHistory()}

                  <form
                    style={card}
                    onSubmit={(e) => {
                      e.preventDefault();

                      void write("activity", {
                        date: day,
                        activity:
                          activity === "Other"
                            ? customActivity.trim()
                            : activity,
                        minutes: Number(
                          minutes === "custom"
                            ? customMinutes
                            : minutes
                        ),
                      });
                    }}
                  >
                    <h2>🏃 Add activity update</h2>

                    {dateField()}

                    <label>
                      Activity type

                      <select
                        style={input}
                        required
                        value={activity}
                        onChange={(e) =>
                          setActivity(e.target.value)
                        }
                      >
                        <option value="">
                          Select activity
                        </option>

                        {activityOptions.map((a) => (
                          <option key={a}>{a}</option>
                        ))}
                      </select>
                    </label>

                    {activity === "Other" && (
                      <label>
                        Describe activity

                        <input
                          style={input}
                          required
                          maxLength={120}
                          value={customActivity}
                          onChange={(e) =>
                            setCustomActivity(
                              e.target.value
                            )
                          }
                        />
                      </label>
                    )}

                    <label>
                      Duration

                      <select
                        style={input}
                        required
                        value={minutes}
                        onChange={(e) =>
                          setMinutes(e.target.value)
                        }
                      >
                        <option value="">
                          Select duration
                        </option>

                        {minuteOptions.map((m) => (
                          <option
                            key={m}
                            value={m}
                          >
                            {m} minutes
                          </option>
                        ))}

                        <option value="custom">
                          Other duration
                        </option>
                      </select>
                    </label>

                    {minutes === "custom" && (
                      <label>
                        Minutes

                        <input
                          style={input}
                          type="number"
                          required
                          min="1"
                          max="1440"
                          step="1"
                          value={customMinutes}
                          onChange={(e) =>
                            setCustomMinutes(
                              e.target.value
                            )
                          }
                        />
                      </label>
                    )}

                    <button
                      type="submit"
                      style={button}
                      disabled={
                        locked ||
                        !activity ||
                        !minutes ||
                        (activity === "Other" &&
                          !customActivity.trim())
                      }
                    >
                      Save activity
                    </button>
                  </form>

                  {/* WATER INTAKE TRACKER */}

                  {waterHistory()}

                  <form
                    style={card}
                    onSubmit={(e) => {
                      e.preventDefault();

                      void write("water", {
                        date: day,
                        amount_ml: Number(
                          water === "custom"
                            ? customWater
                            : water
                        ),
                      });
                    }}
                  >
                    <h2>💧 Log water intake</h2>

                    {dateField()}

                    <label>
                      Amount consumed

                      <select
                        style={input}
                        required
                        value={water}
                        onChange={(e) =>
                          setWater(e.target.value)
                        }
                      >
                        <option value="">
                          Select water amount
                        </option>

                        {waterOptions.map((m) => (
                          <option key={m} value={m}>
                            {m} ml
                          </option>
                        ))}

                        <option value="custom">
                          Other amount
                        </option>
                      </select>
                    </label>

                    {water === "custom" && (
                      <label>
                        Amount (ml)

                        <input
                          style={input}
                          type="number"
                          min="1"
                          max="3000"
                          required
                          step="1"
                          value={customWater}
                          onChange={(e) =>
                            setCustomWater(
                              e.target.value
                            )
                          }
                        />
                      </label>
                    )}

                    <p style={{ fontSize: 13 }}>
                      Each saved drink is added
                      to the total for the selected date.
                    </p>

                    <button
                      type="submit"
                      style={button}
                      disabled={locked || !water}
                    >
                      Save water intake
                    </button>
                  </form>

                  {/* ADULT WEIGHT TRACKER */}

                  {adult && (
                    <>
                      {weightHistory()}

                      <form
                        style={card}
                        onSubmit={(e) => {
                          e.preventDefault();

                          void write("weight", {
                            date: day,
                            weight: Number(weight),
                            height_cm: height,
                          });
                        }}
                      >
                        <h2>
                          ⚖️ Add weight measurement
                        </h2>

                        {dateField()}

                        <label>
                          Weight (kg)

                          <input
                            style={input}
                            type="number"
                            required
                            min=".1"
                            max="500"
                            step=".1"
                            value={weight}
                            onChange={(e) =>
                              setWeight(e.target.value)
                            }
                          />
                        </label>

                        <label>
                          Height (cm, optional)

                          <input
                            style={input}
                            type="number"
                            min="50"
                            max="300"
                            step=".1"
                            value={height}
                            onChange={(e) =>
                              setHeight(e.target.value)
                            }
                          />
                        </label>

                        <button
                          type="submit"
                          style={button}
                          disabled={locked || !weight}
                        >
                          Save measurement
                        </button>
                      </form>
                    </>
                  )}
                </>
              )}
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

              {sleepHistory()}

              {trackerReady && (
                <>
                  {activityHistory()}
                  {waterHistory()}
                  {adult && weightHistory()}
                </>
              )}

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
          disabled={locked}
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
