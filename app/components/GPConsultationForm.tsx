"use client";

import { useState, type CSSProperties, type FormEvent } from "react";

// Preview only: no real patient details, storage, payment or referral calls.
// This component must be connected to verified server-side patient records
// and a secure consultation endpoint before becoming a clinical intake form.

const demoPatient = {
  firstName: "Test",
  surname: "Patient",
  dob: "1996-06-15",
  gender: "Not specified",
  mobile: "0000000000",
  email: "patient@example.invalid",
};

function calculateAge(dob: string) {
  const [year, month, day] = dob.split("-").map(Number);
  const today = new Date();
  return today.getFullYear() - year -
    Number(today.getMonth() + 1 < month ||
      (today.getMonth() + 1 === month && today.getDate() < day));
}

const field: CSSProperties = {
  width: "100%", boxSizing: "border-box", padding: "12px 14px",
  fontSize: 16, border: "1px solid #C8D7CF", borderRadius: 12,
  color: "#153E37", background: "#fff", marginTop: 6,
  marginBottom: 14, fontFamily: "inherit",
};

const card: CSSProperties = {
  background: "#fff", border: "1px solid #E4EAE3",
  borderRadius: 18, padding: 17, marginBottom: 14,
};

const label: CSSProperties = {
  display: "block", fontWeight: 600, fontSize: 14,
};

const h2: CSSProperties = { fontSize: 21, margin: "0 0 14px" };
const button: CSSProperties = {
  width: "100%", padding: "14px 16px", borderRadius: 14,
  border: 0, background: "#147D64", color: "#fff",
  fontSize: 16, fontWeight: 700, cursor: "pointer",
};

export default function GPConsultationForm({ onBack }: { onBack: () => void }) {
  const [reason, setReason] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [onset, setOnset] = useState("");
  const [conditions, setConditions] = useState("");
  const [medications, setMedications] = useState("");
  const [allergies, setAllergies] = useState("");
  const [contactConfirmed, setContactConfirmed] = useState(false);
  const [demoConsent, setDemoConsent] = useState(false);
  const [previewComplete, setPreviewComplete] = useState(false);

  function preview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!reason.trim() || !contactConfirmed || !demoConsent) return;
    setPreviewComplete(true);
    // Discard free-text values rather than persist or transmit them.
    setReason("");
    setSymptoms("");
    setOnset("");
    setConditions("");
    setMedications("");
    setAllergies("");
    setContactConfirmed(false);
    setDemoConsent(false);
  }

  return (
    <section style={{ maxWidth: 520, margin: "0 auto", padding: 16,
      color: "#153E37", background: "#F5F8F4", minHeight: "100dvh",
      boxSizing: "border-box", fontFamily: "Arial, sans-serif" }}>
      <button type="button" onClick={onBack} style={{ ...button,
        background: "#153E37", width: "auto", marginBottom: 16 }}>
        ← Back
      </button>
      <h1 style={{ fontSize: 29, margin: "0 0 7px" }}>Virtual GP consultation</h1>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
        background: "#DCEEE0", borderRadius: 16, padding: 16, margin: "14px 0" }}>
        <div><strong>Virtual consultation</strong><div style={{ fontSize: 13, marginTop: 4 }}>With a qualified doctor</div></div>
        <strong style={{ fontSize: 26, whiteSpace: "nowrap" }}>R250</strong>
      </div>
      <p role="note" style={{ background: "#FFF0CF", padding: 12, borderRadius: 12,
        fontSize: 14, lineHeight: 1.5 }}>
        Test preview only. Use fictional details. No appointment, payment or referral is created.
      </p>
      {previewComplete ? (
        <div style={card} role="status" aria-live="polite">
          <h2 style={h2}>Consultation form preview complete</h2>
          <p>In the secure clinical version, the next step will be R250 Stripe checkout.
            No information has been sent to CareScriber and no payment has been taken.</p>
          <button style={button} type="button" onClick={() => setPreviewComplete(false)}>Start another preview</button>
        </div>
      ) : (
        <form onSubmit={preview} autoComplete="off">
          <div style={card}>
            <h2 style={h2}>Patient details</h2>
            <p style={{ fontSize: 13, marginTop: -6, color: "#4C655D" }}>
              Example values. In the live form, these come from the verified account.
            </p>
            <label style={label}>First name<input style={field} value={demoPatient.firstName} readOnly /></label>
            <label style={label}>Surname<input style={field} value={demoPatient.surname} readOnly /></label>
            <div style={{display:"grid", gridTemplateColumns:"minmax(0, 1fr) 80px", gap:10}}>
              <label style={label}>Date of birth<input style={field} type="date" value={demoPatient.dob} readOnly /></label>
              <label style={label}>Age<input style={field} value={calculateAge(demoPatient.dob)} readOnly /></label>
            </div>
            <label style={label}>Gender<input style={field} value={demoPatient.gender} readOnly /></label>
            <label style={label}>Mobile number<input style={field} type="tel" value={demoPatient.mobile} readOnly /></label>
            <label style={label}>Email<input style={field} type="email" value={demoPatient.email} readOnly /></label>
            <label style={{display:"flex", gap:10, alignItems:"flex-start", fontSize:14}}>
              <input type="checkbox" required checked={contactConfirmed}
                onChange={e => setContactConfirmed(e.target.checked)} /> Confirm contact details (demo)
            </label>
          </div>
          <div style={card}>
            <h2 style={h2}>Consultation details</h2>
            <label style={label}>Reason for consultation *
              <textarea style={field} rows={3} required maxLength={500}
                value={reason} onChange={e => setReason(e.target.value)}
                placeholder="Enter a fictional reason for seeing a doctor" />
            </label>
            <label style={label}>Current symptoms (optional)
              <textarea style={field} rows={3} maxLength={500}
                value={symptoms} onChange={e => setSymptoms(e.target.value)}
                placeholder="Fictional symptoms, if appropriate" />
            </label>
            <label style={label}>When did the symptoms start?
              <select style={field} value={onset} onChange={e => setOnset(e.target.value)}>
                <option value="">Select if applicable</option>
                <option>Today</option>
                <option>1–3 days ago</option>
                <option>4–7 days ago</option>
                <option>More than a week ago</option>
                <option>Not sure</option>
                <option>Not applicable</option>
              </select>
            </label>
          </div>
          <div style={card}>
            <h2 style={h2}>Medical information</h2>
            <p style={{fontSize:13, color:"#4C655D"}}>
              Confirm or update these details before sharing with the doctor.
              Use fictional information in this preview.
            </p>
            <label style={label}>Existing medical conditions
              <textarea style={field} rows={2} value={conditions} maxLength={500}
                onChange={e => setConditions(e.target.value)} placeholder="List conditions, none, or unknown" />
            </label>
            <label style={label}>Current medications
              <textarea style={field} rows={2} value={medications} maxLength={500}
                onChange={e => setMedications(e.target.value)} placeholder="List medicines, none, or unknown" />
            </label>
            <label style={label}>Known allergies
              <textarea style={field} rows={2} value={allergies} maxLength={500}
                onChange={e => setAllergies(e.target.value)} placeholder="List allergies, none, or unknown" />
            </label>
          </div>
          <div style={card}>
            <h2 style={h2}>Consent & payment</h2>
            <label style={{ display:"flex", alignItems:"flex-start", gap:10,
              marginBottom:16, fontSize:14, lineHeight:1.5 }}>
              <input type="checkbox" required checked={demoConsent}
                onChange={e => setDemoConsent(e.target.checked)} />
              I understand this is a fictional simulation of consultation and
              information-sharing consent, not a valid consent record.
            </label>
            <p style={{lineHeight:1.5, fontSize:14}}>Not an emergency service.
              If you need urgent medical attention, seek local emergency care.</p>
            <div style={{display:"flex", justifyContent:"space-between",
              padding:"13px 0", borderTop:"1px solid #E4EAE3", fontSize:17}}>
              <strong>Total consultation fee</strong><strong>R250.00</strong>
            </div>
            <button type="submit" disabled={!reason.trim() || !contactConfirmed || !demoConsent}
              style={{...button, opacity: !reason.trim() || !contactConfirmed || !demoConsent ? 0.55 : 1}}>
              Preview R250 checkout →
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
