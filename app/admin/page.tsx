"use client";

import React, { useState, type CSSProperties, type FormEvent } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type ReviewStatus = "pending" | "approved" | "rejected";
type Review = {
  patient_id: string;
  full_name: string | null;
  dob: string;
  age: number;
  submitted_at: string | null;
  expires_at: string;
  privacy_version: string;
  has_evidence: boolean;
  account_status: string;
  review_status: ReviewStatus;
  reason_code: string | null;
  decided_at: string | null;
  reviewable: boolean;
};

const reasons = {
  fictional_details_reviewed: "Fictional test details reviewed",
  incomplete_test_details: "Incomplete test details",
  identity_or_age_mismatch: "Identity or age mismatch",
  test_scope_not_met: "Outside permitted test scope",
  other_review_failure: "Other review failure",
};

const field: CSSProperties = {
  width: "100%", boxSizing: "border-box", padding: 13, margin: "7px 0 16px",
  border: "1px solid #CBD5D1", borderRadius: 12, fontSize: 16, color: "#153E37",
  background: "#fff",
};
const action: CSSProperties = {
  ...field, width: "auto", margin: 0, color: "white", background: "#147D64",
  border: 0, fontWeight: 700, cursor: "pointer",
};
const panel: CSSProperties = {
  background: "#fff", padding: 20, borderRadius: 18, border: "1px solid #DCE9E3",
};
const colours: Record<ReviewStatus, string> = {
  pending: "#FFF0CF", approved: "#DCEEE0", rejected: "#FDE4E4",
};

function dateLabel(value: string | null) {
  if (!value) return "Not recorded";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Not recorded";
  return d.toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg",
    dateStyle: "medium", timeStyle: "short" });
}

function reasonLabel(code: string | null) {
  return code ? (reasons[code as keyof typeof reasons] || "Review recorded") : "—";
}

async function fetchReviews(sb: SupabaseClient): Promise<Review[]> {
  const { data, error } = await sb.rpc("calgpt_admin_list_reviews");
  if (error || !Array.isArray(data)) throw new Error("Review access unavailable");
  return data as Review[];
}

export default function AdminPage() {
  const [client, setClient] = useState<SupabaseClient | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rows, setRows] = useState<Review[]>([]);
  const [filter, setFilter] = useState<"all" | ReviewStatus>("all");
  const [selected, setSelected] = useState<Review | null>(null);
  const [decision, setDecision] = useState<"approved" | "rejected">("approved");
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setMessage("");
    let sb: SupabaseClient | null = null;
    try {
      sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        });
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      const data = await fetchReviews(sb);
      setRows(data); setClient(sb);
      setMessage("Reviewer access confirmed.");
    } catch {
      if (sb) { try { await sb.auth.signOut({ scope: "local" }); } catch {} }
      setClient(null); setRows([]);
      setMessage("Unable to sign in or verify reviewer permissions.");
    } finally {
      setPassword(""); setBusy(false);
    }
  }

  async function logout() {
    if (busy) return;
    setBusy(true);
    try { await client?.auth.signOut({ scope: "local" }); }
    finally {
      setClient(null); setEmail(""); setPassword(""); setRows([]); setSelected(null);
      setReason(""); setConfirmed(false); setMessage(""); setFilter("all"); setBusy(false);
    }
  }

  async function refresh() {
    if (!client || busy) return;
    setBusy(true); setMessage("");
    try { setRows(await fetchReviews(client)); setSelected(null); }
    catch { setRows([]); setSelected(null); setMessage("Unable to refresh. Sign out and sign in again."); }
    finally { setBusy(false); }
  }

  async function submitReview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!client || !selected || !selected.reviewable || busy) return;
    if (decision === "approved" && !confirmed) {
      setMessage("Confirm that you independently reviewed fictional pilot details."); return;
    }
    if (decision === "rejected" && !reason) {
      setMessage("Select a rejection reason."); return;
    }
    setBusy(true); setMessage("");
    let saved = false;
    try {
      const { data, error } = await client.rpc("calgpt_admin_decide_review", {
        p_patient_id: selected.patient_id,
        p_decision: decision,
        p_reason_code: decision === "approved" ? "fictional_details_reviewed" : reason,
        p_confirmed_fictional: confirmed,
      });
      if (error || data?.review_status !== decision) throw new Error("Review failed");
      saved = true;
      setSelected(null); setConfirmed(false); setReason("");
      setRows(await fetchReviews(client));
      setMessage(decision === "approved"
        ? "Pilot approved. Clinical access remains disabled."
        : "Pilot rejected. The decision has been recorded.");
    } catch {
      setRows([]); setSelected(null);
      setMessage(saved
        ? "Decision saved, but the queue could not refresh. Select Refresh before continuing."
        : "Decision could not be confirmed. Refresh the queue before attempting another review.");
    } finally { setBusy(false); }
  }

  const shown = rows.filter(r => filter === "all" || r.review_status === filter);

  return (
    <main style={{ minHeight: "100dvh", background: "#F5F8F4", color: "#153E37",
      fontFamily: "Arial, sans-serif", padding: 16, boxSizing: "border-box" }}>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
          flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
          <div>
            <p style={{ margin: "8px 0", fontWeight: 700, color: "#147D64" }}>CalGPT</p>
            <h1 style={{ margin: 0 }}>Enrolment review</h1>
          </div>
          {client ? <button style={{ ...action, background: "#334155" }} disabled={busy} onClick={logout}>Logout</button>
            : <a href="/" style={{ color: "#147D64" }}>Back to CalGPT</a>}
        </header>

        <p role="note" style={{ background: "#FFF0CF", padding: 14, borderRadius: 12 }}>
          Adult fictional pilot only. Do not enter or review real patient information.
          A pilot approval does not activate clinical services.
        </p>
        {message && <p role="status" aria-live="polite" style={{ ...panel, padding: 14 }}>{message}</p>}

        {!client ? (
          <form onSubmit={login} style={{ ...panel, maxWidth: 460, margin: "20px auto" }}>
            <h2 style={{ marginTop: 0 }}>Independent reviewer login</h2>
            <label>Email address<input style={field} type="email" autoComplete="username"
              required value={email} onChange={e => setEmail(e.target.value)} disabled={busy} /></label>
            <label>Password<input style={field} type="password" autoComplete="current-password"
              required value={password} onChange={e => setPassword(e.target.value)} disabled={busy} /></label>
            <button style={{ ...action, width: "100%" }} disabled={busy}>{busy ? "Checking…" : "Log in"}</button>
          </form>
        ) : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 12 }}>
              {(["pending", "approved", "rejected"] as const).map(status => (
                <div key={status} style={{ ...panel, background: colours[status] }}>
                  <div style={{ textTransform: "capitalize", fontWeight: 700 }}>{status}</div>
                  <div style={{ fontSize: 30, marginTop: 6, fontWeight: 900 }}>{rows.filter(r => r.review_status === status).length}</div>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 13, color: "#52635E" }}>Counts cover the latest eligible records returned (up to 200).</p>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", margin: "16px 0" }}>
              <label>Show{" "}
                <select value={filter} onChange={e => setFilter(e.target.value as "all" | ReviewStatus)}
                  disabled={busy} style={{ ...field, width: "auto", margin: 0 }}>
                  <option value="all">All reviews</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </label>
              <button style={action} onClick={refresh} disabled={busy}>Refresh</button>
            </div>
            {selected && (
              <form style={{ ...panel, marginBottom: 16 }} onSubmit={submitReview}>
                <h2 style={{ marginTop: 0 }}>Review: {selected.full_name || "Test enrolment"}</h2>
                <p>Check approved fictional details and evidence independently. Recorded decisions cannot be edited from this screen.</p>
                <label>Decision
                  <select style={field} value={decision} disabled={busy} onChange={e => {
                    setDecision(e.target.value as "approved" | "rejected"); setConfirmed(false); setReason("");
                  }}>
                    <option value="approved">Approve pilot enrolment</option>
                    <option value="rejected">Reject pilot enrolment</option>
                  </select>
                </label>
                {decision === "approved" ? (
                  <label style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 18 }}>
                    <input type="checkbox" checked={confirmed} disabled={busy} required onChange={e => setConfirmed(e.target.checked)} />
                    I independently reviewed the fictional adult test record, its authorisation and evidence. This is not consent or clinical activation.
                  </label>
                ) : (
                  <label>Reason
                    <select style={field} required value={reason} disabled={busy} onChange={e => setReason(e.target.value)}>
                      <option value="">Select a reason</option>
                      {Object.entries(reasons).filter(([code]) => code !== "fictional_details_reviewed").map(([code,label]) =>
                        <option key={code} value={code}>{label}</option>)}
                    </select>
                  </label>
                )}
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button style={{ ...action, background: decision === "rejected" ? "#B91C1C" : "#147D64" }}
                    disabled={busy || (decision === "approved" ? !confirmed : !reason)}>
                    {busy ? "Saving…" : "Record decision"}
                  </button>
                  <button type="button" style={{ ...action, background: "#334155" }} disabled={busy} onClick={() => {
                    setSelected(null); setConfirmed(false); setReason("");
                  }}>Cancel</button>
                </div>
              </form>
            )}
            <div style={{ display: "grid", gap: 12 }}>
              {shown.length === 0 && <div style={panel}>No eligible records in this view.</div>}
              {shown.map(r => (
                <article key={r.patient_id} style={panel}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                    <div><h2 style={{ margin: "0 0 5px", fontSize: 19 }}>{r.full_name || "Test enrolment"}</h2>
                      <div>Adult pilot · {r.age} years · DOB {r.dob}</div></div>
                    <span style={{ background: colours[r.review_status], padding: "6px 10px", borderRadius: 99, fontWeight: 700, textTransform: "capitalize" }}>{r.review_status}</span>
                  </div>
                  <dl style={{ display: "grid", gridTemplateColumns: "minmax(100px, 1fr) 2fr", gap: 8, fontSize: 14, margin: "14px 0" }}>
                    <dt>Record ID</dt><dd style={{ margin: 0, overflowWrap: "anywhere" }}>{r.patient_id}</dd>
                    <dt>Submitted</dt><dd style={{ margin: 0 }}>{dateLabel(r.submitted_at)}</dd>
                    <dt>Authorisation expires</dt><dd style={{ margin: 0 }}>{dateLabel(r.expires_at)}</dd>
                    <dt>Privacy version</dt><dd style={{ margin: 0 }}>{r.privacy_version}</dd>
                    <dt>Evidence reference</dt><dd style={{ margin: 0 }}>{r.has_evidence ? "Recorded; verify independently" : "Missing"}</dd>
                    <dt>Clinical account</dt><dd style={{ margin: 0 }}>{r.account_status} (pilot review does not activate care)</dd>
                    {r.decided_at && <><dt>Reviewed</dt><dd style={{ margin: 0 }}>{dateLabel(r.decided_at)}</dd>
                      <dt>Reason</dt><dd style={{ margin: 0 }}>{reasonLabel(r.reason_code)}</dd></>}
                  </dl>
                  {r.reviewable && <button style={action} disabled={busy} onClick={() => {
                    setSelected(r); setDecision("approved"); setReason(""); setConfirmed(false); setMessage("");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}>Review enrolment</button>}
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
