"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Existing app/page.tsx may still supply initialPatient. It is deliberately
// ignored: only the authenticated, approved Supabase RPC supplies identity.
type Props = { onBack: () => void; initialPatient?: unknown };

type Patient = {
  full_name: string;
  dob: string;
  gender: string;
  dial_code: string | null;
  mobile: string;
  email: string;
  conditions: string | null;
  medications: string | null;
  allergies: string | null;
  account_status: "pending";
  height: number | null;
  weight: number | null;
  bmi: number | null;
  updated_at: string | null;
  exercise_history: string | null;
  activity: string | null;
  sleep_average: string | null;
  water_intake: string | null;
  eating_habits: string | null;
  weight_history: { log_date: string; weight: number }[];
  meal_scans_30d: number;
  meal_days_30d: number;
};

const field: CSSProperties = {
  width: "100%", boxSizing: "border-box", padding: "12px 14px",
  fontSize: 16, border: "1px solid #C8D7CF", borderRadius: 12,
  color: "#153E37", background: "#fff", marginTop: 6,
  marginBottom: 14, fontFamily: "inherit",
};
const card: CSSProperties = {
  background: "#fff", border: "1px solid #E4EAE3", borderRadius: 18,
  padding: 17, marginBottom: 14,
};
const label: CSSProperties = { display: "block", fontWeight: 600, fontSize: 14 };
const button: CSSProperties = {
  width: "100%", padding: "14px 16px", borderRadius: 14, border: 0,
  background: "#147D64", color: "#fff", fontSize: 16,
  fontWeight: 700, cursor: "pointer",
};

function age(dob: string) {
  const [y, m, d] = dob.split("-").map(Number);
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const value = (key: string) => Number(today.find(p => p.type === key)?.value);
  const cy = value("year"), cm = value("month"), cd = value("day");
  return cy - y - Number(cm < m || (cm === m && cd < d));
}

function isPatient(value: unknown): value is Patient {
  if (!value || typeof value !== "object") return false;
  const p = value as Partial<Patient>;
  return typeof p.full_name === "string" && p.full_name.trim().length > 0 &&
    typeof p.dob === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.dob) &&
    age(p.dob) >= 18 && age(p.dob) <= 120 &&
    typeof p.gender === "string" && typeof p.mobile === "string" &&
    typeof p.email === "string" && p.account_status === "pending" && Array.isArray(p.weight_history);
}

export default function GPConsultationForm({ onBack }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [patient, setPatient] = useState<Patient | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  const [reason, setReason] = useState("");
  const [reasonDetails, setReasonDetails] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [onset, setOnset] = useState("");
  const [conditions, setConditions] = useState("");
  const [medications, setMedications] = useState("");
  const [allergies, setAllergies] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);

  function clearForm() {
    setReason(""); setReasonDetails(""); setSymptoms(""); setOnset("");
    setConditions(""); setMedications(""); setAllergies("");
    setConfirmed(false); setAcknowledged(false);
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(""); setPatient(null); clearForm();
    let sb: SupabaseClient | null = null;
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!url || !key) throw new Error("Missing Supabase configuration");

      // Use a temporary session only. Never use service-role keys in the browser.
      sb = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      const response = await sb.auth.signInWithPassword({
        email: email.trim(), password,
      });
      setPassword("");
      if (response.error) throw response.error;

      const { data, error: rpcError } = await sb.rpc("calgpt_gp_preview_health_context");
      if (rpcError) throw rpcError;
      if (data?.state !== "ready" || !isPatient(data.profile)) {
        setError("No approved fictional adult profile is available. Complete the secure enrolment pilot first.");
        return;
      }

      setPatient(data.profile);
      setConditions(data.profile.conditions || "");
      setMedications(data.profile.medications || "");
      setAllergies(data.profile.allergies || "");
      setEmail("");
    } catch {
      setError("Unable to verify pilot access. Check your login or contact the pilot administrator.");
    } finally {
      // Identity data stays in component memory for this preview only.
      if (sb) {
        try { await sb.auth.signOut({ scope: "local" }); }
        catch { /* No session is persisted. */ }
      }
      setPassword(""); setBusy(false);
    }
  }

  function finish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!patient || !reason.trim() || !confirmed || !acknowledged) return;
    clearForm(); setPatient(null); setComplete(true);
  }

  function leave() {
    clearForm(); setPatient(null); setEmail(""); setPassword(""); setError("");
    onBack();
  }

  function formatNumber(value: number | null, unit: string) {
    return typeof value === "number" && Number.isFinite(value) && value > 0
      ? `${value.toFixed(1)}${unit}` : "Not recorded";
  }
  function formatDate(value: string | null) {
    if (!value) return "Not recorded";
    const d = new Date(value);
    return Number.isFinite(d.getTime()) ? d.toLocaleDateString("en-ZA", { timeZone: "Africa/Johannesburg" }) : "Not recorded";
  }
  const parts = patient?.full_name.trim().split(/\s+/) || [];

  return (
    <section style={{ maxWidth: 520, margin: "0 auto", padding: 16,
      color: "#153E37", background: "#F5F8F4", minHeight: "100dvh",
      boxSizing: "border-box", fontFamily: "Arial, sans-serif" }}>
      <button type="button" onClick={leave} disabled={busy}
        style={{ ...button, background: "#153E37", width: "auto", marginBottom: 16 }}>
        ← Back
      </button>
      <h1 style={{ fontSize: 29, margin: "0 0 7px" }}>Virtual GP consultation</h1>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
        background: "#DCEEE0", borderRadius: 16, padding: 16, margin: "14px 0" }}>
        <div><strong>Virtual consultation</strong><div style={{ fontSize: 13, marginTop: 4 }}>With a qualified doctor</div></div>
        <strong style={{ fontSize: 26, whiteSpace: "nowrap" }}>R250</strong>
      </div>

      <p role="note" style={{ background: "#FFF0CF", padding: 12, borderRadius: 12, fontSize: 14, lineHeight: 1.5 }}>
        Secure adult pilot — use approved fictional accounts and details only.
        No real appointment, payment, medical record or referral is created.
      </p>

      {complete ? (
        <div style={card} role="status" aria-live="polite">
          <h2>Consultation preview complete</h2>
          <p>No payment was taken and no consultation details were saved or sent.</p>
          <button type="button" style={button} onClick={() => setComplete(false)}>Start another test</button>
        </div>
      ) : !patient ? (
        <form style={card} onSubmit={login}>
          <h2 style={{ marginTop: 0 }}>Verify your CalGPT account</h2>
          <p style={{ fontSize: 14 }}>Sign in with the approved fictional adult account registered through secure enrolment.</p>
          <label style={label}>Email
            <input style={field} type="email" autoComplete="email" required value={email}
              onChange={e => setEmail(e.target.value)} disabled={busy} />
          </label>
          <label style={label}>Password
            <input style={field} type="password" autoComplete="current-password" required value={password}
              onChange={e => setPassword(e.target.value)} disabled={busy} />
          </label>
          {error && <p role="alert" style={{ color: "#9F2525" }}>{error}</p>}
          <button style={button} type="submit" disabled={busy || !email.trim() || !password}>
            {busy ? "Verifying…" : "Retrieve patient details"}
          </button>
          <p style={{ fontSize: 14 }}><a href="/account" style={{ color: "#147D64" }}>Complete secure enrolment</a></p>
        </form>
      ) : (
        <form onSubmit={finish} autoComplete="off">
          <div style={card}>
            <h2 style={{ marginTop: 0 }}>Patient details</h2>
            <p style={{ fontSize: 13, color: "#147D64" }}>Retrieved from your approved Supabase test profile.</p>
            <label style={label}>First name<input style={field} readOnly value={parts[0] || ""} /></label>
            <label style={label}>Surname<input style={field} readOnly value={parts.slice(1).join(" ")} /></label>
            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 80px", gap: 10 }}>
              <label style={label}>Date of birth<input style={field} type="date" readOnly value={patient.dob} /></label>
              <label style={label}>Age<input style={field} readOnly value={age(patient.dob)} /></label>
            </div>
            <label style={label}>Gender<input style={field} readOnly value={patient.gender} /></label>
            <label style={label}>Mobile number<input style={field} readOnly value={[patient.dial_code, patient.mobile].filter(Boolean).join(" ")} /></label>
            <label style={label}>Verified email<input style={field} readOnly type="email" value={patient.email} /></label>
            <label style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: 14 }}>
              <input type="checkbox" required checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />
              I have reviewed the fictional patient details and health profile below.
            </label>
          </div>
          <div style={card}>
            <h2 style={{ marginTop: 0 }}>Existing health profile</h2>
            <p style={{ fontSize: 13 }}>Saved profile measurements (self-reported). Confirm accuracy before any clinical use.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
              {[
                ["Height", formatNumber(patient.height, " cm")],
                ["Weight", formatNumber(patient.weight, " kg")],
                ["BMI", formatNumber(patient.bmi, " kg/m²")],
              ].map(([name, value]) => <div key={name} style={{ background: "#F5F8F4", padding: 10, borderRadius: 10, overflowWrap: "anywhere" }}><small>{name}</small><div style={{ marginTop: 6, fontWeight: 700 }}>{value}</div></div>)}
            </div>
            <p style={{ fontSize: 13 }}>Profile last updated: {formatDate(patient.updated_at)} (not necessarily the measurement date).</p>
            <h3>Enrolment lifestyle answers</h3>
            {[
              ["Exercise", patient.exercise_history],
              ["Activity level", patient.activity],
              ["Usual sleep", patient.sleep_average],
              ["Usual water intake", patient.water_intake],
              ["Eating habits", patient.eating_habits],
            ].map(([name, value]) => <div key={name} style={{ padding: "8px 0", borderBottom: "1px solid #E4EAE3" }}><strong>{name}</strong><div>{value?.trim() || "Not recorded"}</div></div>)}
            <p style={{ fontSize: 13 }}>These are enrolment answers, not daily tracker averages.</p>
            <h3>Weight history — last 30 days</h3>
            {patient.weight_history.length === 0 ? <p>Not recorded</p> : <div style={{ maxHeight: 240, overflowY: "auto" }}>
              {patient.weight_history.map((row, index) => <div key={index} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #E4EAE3", padding: 8 }}><span>{formatDate(row.log_date)}</span><strong>{formatNumber(row.weight, " kg")}</strong></div>)}
            </div>}
            {patient.weight_history.length === 100 && <small>Showing the most recent 100 logs.</small>}
            <p><strong>Meal scan history (30 days):</strong> {patient.meal_scans_30d > 0 ? `${patient.meal_scans_30d} successful scans across ${patient.meal_days_30d} recorded days` : "Not recorded"}</p>
            <p style={{ fontSize: 13 }}>Only records linked to this verified account are included. Meal scans may not represent all meals consumed.</p>
          </div>
          <div style={card}>
            <h2 style={{ marginTop: 0 }}>Consultation details</h2>
            <label style={label}>Reason for consultation *
              <select style={field} required value={reason} onChange={e => setReason(e.target.value)}>
                <option value="">Select consultation type</option>
                {["New GP consultation", "GP follow-up consultation", "GLP-1 prescription assessment", "GLP-1 treatment follow-up", "Repeat prescription request", "Chronic medication review", "Laboratory results review", "Medication side effects", "Other medical concern"].map(option => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
            {reason.startsWith("GLP-1") && <p style={{ fontSize: 13 }}>A prescription is subject to assessment by a qualified doctor; it is not guaranteed.</p>}
            {[
              ["Additional consultation information", reasonDetails, setReasonDetails],
              ["Symptoms", symptoms, setSymptoms],
              ["When did symptoms begin?", onset, setOnset],
              ["Medical conditions", conditions, setConditions],
              ["Current medication", medications, setMedications],
              ["Allergies", allergies, setAllergies],
            ].map(([heading, value, setter]) => (
              <label style={label} key={String(heading)}>{String(heading)}
                <textarea style={field} rows={3} maxLength={500}
                  value={value as string}
                  onChange={e => (setter as (s: string) => void)(e.target.value)} />
              </label>
            ))}
          </div>
          <div style={card}>
            <h2 style={{ marginTop: 0 }}>Test acknowledgement</h2>
            <label style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: 14 }}>
              <input type="checkbox" required checked={acknowledged}
                onChange={e => setAcknowledged(e.target.checked)} />
              I confirm these are fictional details. This is not medical consent or a real consultation request.
            </label>
          </div>
          <button type="submit" style={button}
            disabled={!confirmed || !acknowledged || !reason.trim()}>Complete test preview</button>
          <button type="button" style={{ ...button, background: "#153E37", marginTop: 10 }}
            onClick={() => { clearForm(); setPatient(null); }}>Clear patient and return to login</button>
        </form>
      )}
    </section>
  );
}
