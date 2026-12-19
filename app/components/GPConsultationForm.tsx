
"use client";

import {
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";

type Patient = {
  firstName: string;
  surname: string;
  dob: string;
  gender: string;
  mobile: string;
  email: string;
  conditions: string;
  medications: string;
  allergies: string;
};

type Props = {
  onBack: () => void;
  initialPatient?: Partial<Patient>;
};

const emptyPatient: Patient = {
  firstName: "",
  surname: "",
  dob: "",
  gender: "Not specified",
  mobile: "",
  email: "",
  conditions: "",
  medications: "",
  allergies: "",
};

function calculateAge(dob: string): number | null {
  if (!dob) return null;

  const birth = new Date(dob + "T00:00:00");
  const today = new Date();

  if (Number.isNaN(birth.getTime()) || birth > today) {
    return null;
  }

  let age = today.getFullYear() - birth.getFullYear();

  if (
    today.getMonth() < birth.getMonth() ||
    (
      today.getMonth() === birth.getMonth() &&
      today.getDate() < birth.getDate()
    )
  ) {
    age--;
  }

  return age;
}

const field: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px 14px",
  fontSize: 16,
  border: "1px solid #C8D7CF",
  borderRadius: 12,
  color: "#153E37",
  background: "#fff",
  marginTop: 6,
  marginBottom: 14,
  fontFamily: "inherit",
};

const card: CSSProperties = {
  background: "#fff",
  border: "1px solid #E4EAE3",
  borderRadius: 18,
  padding: 17,
  marginBottom: 14,
};

const label: CSSProperties = {
  display: "block",
  fontWeight: 600,
  fontSize: 14,
};

const h2: CSSProperties = {
  fontSize: 21,
  margin: "0 0 14px",
};

const button: CSSProperties = {
  width: "100%",
  padding: "14px 16px",
  borderRadius: 14,
  border: 0,
  background: "#147D64",
  color: "#fff",
  fontSize: 16,
  fontWeight: 700,
  cursor: "pointer",
};

export default function GPConsultationForm({
  onBack,
  initialPatient,
}: Props) {

  const [patient, setPatient] = useState<Patient>({
    ...emptyPatient,
    ...initialPatient,
  });

  const [reason, setReason] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [onset, setOnset] = useState("");
  const [contactConfirmed, setContactConfirmed] = useState(false);
  const [demoConsent, setDemoConsent] = useState(false);
  const [previewComplete, setPreviewComplete] = useState(false);

  const age = calculateAge(patient.dob);
  const isAdult = age !== null && age >= 18;

  function updatePatient(key: keyof Patient, value: string) {
    setPatient(previous => ({
      ...previous,
      [key]: value,
    }));

    setContactConfirmed(false);
    setDemoConsent(false);
  }

  function loadTestPatient() {
    setPatient({
      firstName: "Test",
      surname: "Patient",
      dob: "1996-06-15",
      gender: "Not specified",
      mobile: "0000000000",
      email: "patient@example.invalid",
      conditions: "",
      medications: "",
      allergies: "",
    });

    setContactConfirmed(false);
    setDemoConsent(false);
  }

  const canSubmit =
    patient.firstName.trim() !== "" &&
    patient.surname.trim() !== "" &&
    patient.mobile.trim() !== "" &&
    patient.email.trim() !== "" &&
    isAdult &&
    reason.trim() !== "" &&
    contactConfirmed &&
    demoConsent;

  function preview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!canSubmit) return;

    setPreviewComplete(true);

    // Preview only. No data is stored or transmitted.
    setPatient({ ...emptyPatient });
    setReason("");
    setSymptoms("");
    setOnset("");
    setContactConfirmed(false);
    setDemoConsent(false);
  }

  return (
    <section
      style={{
        maxWidth: 520,
        margin: "0 auto",
        padding: 16,
        color: "#153E37",
        background: "#F5F8F4",
        minHeight: "100dvh",
        boxSizing: "border-box",
        fontFamily: "Arial, sans-serif",
      }}
    >

      <button
        type="button"
        onClick={onBack}
        style={{
          ...button,
          background: "#153E37",
          width: "auto",
          marginBottom: 16,
        }}
      >
        ← Back
      </button>

      <h1 style={{ fontSize: 29, margin: "0 0 7px" }}>
        Virtual GP consultation
      </h1>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "#DCEEE0",
          borderRadius: 16,
          padding: 16,
          margin: "14px 0",
        }}
      >
        <div>
          <strong>Virtual consultation</strong>
          <div style={{ fontSize: 13, marginTop: 4 }}>
            With a qualified doctor
          </div>
        </div>

        <strong style={{ fontSize: 26, whiteSpace: "nowrap" }}>
          R250
        </strong>
      </div>

      <p
        role="note"
        style={{
          background: "#FFF0CF",
          padding: 12,
          borderRadius: 12,
          fontSize: 14,
          lineHeight: 1.5,
        }}
      >
        Test preview only. Use fictional details.
        No appointment, payment or referral is created.
      </p>

      {previewComplete ? (
        <div style={card} role="status" aria-live="polite">
          <h2 style={h2}>
            Consultation form preview complete
          </h2>

          <p>
            The next step in the secure clinical version
            will be R250 Stripe checkout.
            No information has been sent to CareScriber
            and no payment has been taken.
          </p>

          <button
            style={button}
            type="button"
            onClick={() => setPreviewComplete(false)}
          >
            Start another preview
          </button>
        </div>
      ) : (

        <form onSubmit={preview} autoComplete="off">

          <div style={card}>
            <h2 style={h2}>Patient details</h2>

            <p
              style={{
                fontSize: 13,
                marginTop: -6,
                color: "#4C655D",
              }}
            >
              Review or update the fictional enrolment
              information before continuing.
            </p>

            <button
              type="button"
              onClick={loadTestPatient}
              style={{
                ...button,
                background: "#E4EAE3",
                color: "#153E37",
                marginBottom: 15,
              }}
            >
              Load sample patient
            </button>

            <label style={label}>
              First name *
              <input
                style={field}
                value={patient.firstName}
                onChange={e =>
                  updatePatient("firstName", e.target.value)
                }
                required
              />
            </label>

            <label style={label}>
              Surname *
              <input
                style={field}
                value={patient.surname}
                onChange={e =>
                  updatePatient("surname", e.target.value)
                }
                required
              />
            </label>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) 80px",
                gap: 10,
              }}
            >
              <label style={label}>
                Date of birth *
                <input
                  style={field}
                  type="date"
                  value={patient.dob}
                  onChange={e =>
                    updatePatient("dob", e.target.value)
                  }
                  required
                />
              </label>

              <label style={label}>
                Age
                <input
                  style={{
                    ...field,
                    background: "#F1F5F4",
                  }}
                  value={age ?? ""}
                  readOnly
                />
              </label>
            </div>

            {patient.dob && !isAdult && (
              <p style={{ color: "#B45309", fontSize: 13 }}>
                This consultation preview is available
                for adults aged 18 and older.
              </p>
            )}

            <label style={label}>
              Gender
              <select
                style={field}
                value={patient.gender}
                onChange={e =>
                  updatePatient("gender", e.target.value)
                }
              >
                <option>Not specified</option>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </label>

            <label style={label}>
              Mobile number *
              <input
                style={field}
                type="tel"
                value={patient.mobile}
                onChange={e =>
                  updatePatient("mobile", e.target.value)
                }
                required
              />
            </label>

            <label style={label}>
              Email *
              <input
                style={field}
                type="email"
                value={patient.email}
                onChange={e =>
                  updatePatient("email", e.target.value)
                }
                required
              />
            </label>

            <label
              style={{
                display: "flex",
                gap: 10,
                alignItems: "flex-start",
                fontSize: 14,
              }}
            >
              <input
                type="checkbox"
                required
                checked={contactConfirmed}
                onChange={e =>
                  setContactConfirmed(e.target.checked)
                }
              />
              Confirm test patient contact details
            </label>
          </div>

          <div style={card}>
            <h2 style={h2}>Consultation details</h2>

            <label style={label}>
              Reason for consultation *
              <textarea
                style={field}
                rows={3}
                required
                maxLength={500}
                value={reason}
                onChange={e => {
                  setReason(e.target.value);
                  setDemoConsent(false);
                }}
                placeholder="Enter a fictional reason for seeing a doctor"
              />
            </label>

            <label style={label}>
              Current symptoms (optional)
              <textarea
                style={field}
                rows={3}
                maxLength={500}
                value={symptoms}
                onChange={e => {
                  setSymptoms(e.target.value);
                  setDemoConsent(false);
                }}
                placeholder="Describe fictional symptoms"
              />
            </label>

            <label style={label}>
              When did the symptoms start?
              <select
                style={field}
                value={onset}
                onChange={e => {
                  setOnset(e.target.value);
                  setDemoConsent(false);
                }}
              >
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

            <p style={{ fontSize: 13, color: "#4C655D" }}>
              Confirm or update the fictional medical
              details below.
            </p>

            <label style={label}>
              Existing medical conditions
              <textarea
                style={field}
                rows={2}
                value={patient.conditions}
                maxLength={500}
                onChange={e =>
                  updatePatient("conditions", e.target.value)
                }
                placeholder="List conditions, none, or unknown"
              />
            </label>

            <label style={label}>
              Current medications
              <textarea
                style={field}
                rows={2}
                value={patient.medications}
                maxLength={500}
                onChange={e =>
                  updatePatient("medications", e.target.value)
                }
                placeholder="List medicines, none, or unknown"
              />
            </label>

            <label style={label}>
              Known allergies
              <textarea
                style={field}
                rows={2}
                value={patient.allergies}
                maxLength={500}
                onChange={e =>
                  updatePatient("allergies", e.target.value)
                }
                placeholder="List allergies, none, or unknown"
              />
            </label>
          </div>

          <div style={card}>
            <h2 style={h2}>Consent & payment</h2>

            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                marginBottom: 16,
                fontSize: 14,
                lineHeight: 1.5,
              }}
            >
              <input
                type="checkbox"
                required
                checked={demoConsent}
                onChange={e =>
                  setDemoConsent(e.target.checked)
                }
              />

              I understand this is a fictional simulation
              of consultation and information-sharing
              consent, not a valid consent record.
            </label>

            <p style={{ lineHeight: 1.5, fontSize: 14 }}>
              Not an emergency service. If you need urgent
              medical attention, seek local emergency care.
            </p>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "13px 0",
                borderTop: "1px solid #E4EAE3",
                fontSize: 17,
              }}
            >
              <strong>Total consultation fee</strong>
              <strong>R250.00</strong>
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              style={{
                ...button,
                opacity: canSubmit ? 1 : 0.55,
                cursor: canSubmit ? "pointer" : "not-allowed",
              }}
            >
              Preview R250 checkout →
            </button>
          </div>

        </form>
      )}
    </section>
  );
}
