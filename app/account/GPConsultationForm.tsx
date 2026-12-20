"use client";

import {
  useEffect,
  useState,
  type CSSProperties,
} from "react";

import type {
  SupabaseClient,
} from "@supabase/supabase-js";

type Props = {
  authenticatedClient: SupabaseClient;
  onBack: () => void;
};

type Patient = {
  full_name: string;
  dob: string;
  gender: string;
  email: string;
  mobile: string;
  dial_code: string | null;
  account_status: string;
  height: number | null;
  weight: number | null;
  bmi: number | null;
  exercise_history: string | null;
  activity: string | null;
  sleep_average: string | null;
  water_intake: string | null;
  eating_habits: string | null;
  conditions: string | null;
  medications: string | null;
  allergies: string | null;
  updated_at: string | null;
  meal_scans_30d: number;
  meal_days_30d: number;

  weight_history: {
    log_date: string;
    weight: number;
  }[];
};

const card: CSSProperties = {
  background: "#fff",
  borderRadius: 16,
  padding: 20,
  marginBottom: 15,
  border: "1px solid #DCE7E0",
};

const field: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: 12,
  marginTop: 7,
  marginBottom: 15,
  borderRadius: 10,
  border: "1px solid #CBD5D1",
  color: "#173E36",
  background: "#fff",
  fontSize: 16,
  fontFamily: "inherit",
};

const button: CSSProperties = {
  ...field,
  color: "#fff",
  background: "#147D64",
  border: 0,
  fontWeight: 700,
  cursor: "pointer",
};

function calculateAge(dob: string) {
  const [year, month, day] =
    dob.split("-").map(Number);

  const parts = new Intl.DateTimeFormat("en-ZA", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const n = (key: string) =>
    Number(parts.find((p) => p.type === key)?.value);

  return (
    n("year") -
    year -
    Number(
      n("month") < month ||
        (n("month") === month &&
          n("day") < day)
    )
  );
}

function formatValue(
  value: number | null,
  unit: string
) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value <= 0
  ) {
    return "Not recorded";
  }

  return value.toFixed(1) + " " + unit;
}

function formatDate(value: string | null) {
  if (!value) return "Not recorded";

  const date = new Date(value);

  return Number.isFinite(date.getTime())
    ? date.toLocaleDateString("en-ZA", {
        timeZone: "Africa/Johannesburg",
      })
    : "Not recorded";
}

export default function GPConsultationForm({
  authenticatedClient,
  onBack,
}: Props) {
  const [patient, setPatient] =
    useState<Patient | null>(null);

  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [onset, setOnset] = useState("");

  const [conditions, setConditions] =
    useState("");

  const [medications, setMedications] =
    useState("");

  const [allergies, setAllergies] =
    useState("");

  const [confirmed, setConfirmed] =
    useState(false);

  const [acknowledged, setAcknowledged] =
    useState(false);

  const [complete, setComplete] =
    useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadPatient() {
      setBusy(true);

      try {
        const { data, error } =
          await authenticatedClient.rpc(
            "calgpt_gp_preview_health_context"
          );

        if (cancelled) return;

        if (error) throw error;

        const profile =
          data?.profile as Patient | undefined;

        if (
          data?.state !== "ready" ||
          !profile ||
          typeof profile.full_name !== "string" ||
          typeof profile.dob !== "string" ||
          !Number.isFinite(
            calculateAge(profile.dob)
          ) ||
          calculateAge(profile.dob) < 18 ||
          calculateAge(profile.dob) > 120 ||
          profile.account_status !== "pending" ||
          !Array.isArray(profile.weight_history)
        ) {
          setError(
            "No eligible fictional adult test profile is available."
          );

          return;
        }

        setPatient(profile);

        setConditions(profile.conditions || "");
        setMedications(profile.medications || "");
        setAllergies(profile.allergies || "");
      } catch {
        if (!cancelled) {
          setError(
            "Unable to retrieve the test health records."
          );
        }
      } finally {
        if (!cancelled) {
          setBusy(false);
        }
      }
    }

    loadPatient();

    return () => {
      cancelled = true;
    };
  }, [authenticatedClient]);

  function clearForm() {
    setPatient(null);
    setReason("");
    setDetails("");
    setSymptoms("");
    setOnset("");
    setConditions("");
    setMedications("");
    setAllergies("");
    setConfirmed(false);
    setAcknowledged(false);
  }

  function leave() {
    clearForm();
    onBack();
  }

  const summary = patient
    ? [
        ["Patient", patient.full_name],
        ["Age", String(calculateAge(patient.dob))],
        ["Consultation reason", reason],
        ["Additional details", details],
        ["Symptoms", symptoms],
        ["Symptom onset", onset],
        ["Medical conditions", conditions],
        ["Current medication", medications],
        ["Allergies", allergies],
        [
          "Height",
          formatValue(patient.height, "cm"),
        ],
        [
          "Weight",
          formatValue(patient.weight, "kg"),
        ],
        [
          "BMI",
          formatValue(patient.bmi, "kg/m²"),
        ],
        ["Exercise", patient.exercise_history],
        ["Activity level", patient.activity],
        ["Sleep", patient.sleep_average],
        ["Water intake", patient.water_intake],
        ["Eating habits", patient.eating_habits],
        [
          "Meal scans — 30 days",
          String(patient.meal_scans_30d),
        ],
      ]
    : [];

  return (
    <main
      style={{
        maxWidth: 600,
        margin: "0 auto",
        padding: 16,
        background: "#F4F8F4",
        color: "#173E36",
        fontFamily: "Arial, sans-serif",
        minHeight: "100dvh",
        boxSizing: "border-box",
      }}
    >
      <button
        style={{
          ...button,
          width: "auto",
          background: "#173E36",
        }}
        onClick={leave}
      >
        ← Back to account
      </button>

      <h1>GP consultation</h1>

      <div style={card}>
        <p>
          <strong>Fictional adult consultation preview</strong>
        </p>

        <p>
          No real appointment, prescription, payment
          or referral is created.
        </p>
      </div>

      {busy && (
        <p>Retrieving your health profile...</p>
      )}

      {error && (
        <p role="alert" style={{ color: "#A12626" }}>
          {error}
        </p>
      )}

      {complete && (
        <div style={card}>
          <h2>Preview completed successfully</h2>

          <p>
            No consultation was submitted and
            no payment was collected.
          </p>

          <button style={button} onClick={leave}>
            Return to account
          </button>
        </div>
      )}

      {patient && !complete && (
        <form
          onSubmit={(e) => {
            e.preventDefault();

            if (
              !confirmed ||
              !acknowledged ||
              !reason
            ) {
              return;
            }

            clearForm();
            setComplete(true);
          }}
        >
          <div style={card}>
            <h2>Patient information</h2>

            {[
              ["Full name", patient.full_name],
              ["Date of birth", patient.dob],
              [
                "Age",
                String(calculateAge(patient.dob)),
              ],
              ["Gender", patient.gender],
              ["Email", patient.email],
              [
                "Mobile number",
                [
                  patient.dial_code,
                  patient.mobile,
                ]
                  .filter(Boolean)
                  .join(" "),
              ],
            ].map(([heading, value]) => (
              <label
                key={heading}
                style={{ display: "block" }}
              >
                {heading}

                <input
                  style={field}
                  readOnly
                  value={value}
                />
              </label>
            ))}

            <label>
              <input
                type="checkbox"
                required
                checked={confirmed}
                onChange={(e) =>
                  setConfirmed(e.target.checked)
                }
              />

              I have reviewed the fictional patient
              information and health history.
            </label>
          </div>

          <div style={card}>
            <h2>Existing health profile</h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(3, minmax(0, 1fr))",
                gap: 8,
              }}
            >
              {[
                [
                  "Height",
                  formatValue(patient.height, "cm"),
                ],
                [
                  "Weight",
                  formatValue(patient.weight, "kg"),
                ],
                [
                  "BMI",
                  formatValue(patient.bmi, "kg/m²"),
                ],
              ].map(([heading, value]) => (
                <div
                  key={heading}
                  style={{
                    background: "#E4EEE8",
                    padding: 12,
                    borderRadius: 10,
                    overflowWrap: "anywhere",
                  }}
                >
                  <small>{heading}</small>

                  <p>
                    <strong>{value}</strong>
                  </p>
                </div>
              ))}
            </div>

            <p>
              Profile last updated:{" "}
              {formatDate(patient.updated_at)}
            </p>

            <h3>Lifestyle information</h3>

            {[
              ["Exercise", patient.exercise_history],
              ["Activity", patient.activity],
              ["Sleep", patient.sleep_average],
              ["Water intake", patient.water_intake],
              ["Eating habits", patient.eating_habits],
            ].map(([heading, value]) => (
              <div
                key={heading}
                style={{
                  padding: "10px 0",
                  borderBottom: "1px solid #DCE7E0",
                }}
              >
                <strong>{heading}</strong>

                <div>{value || "Not recorded"}</div>
              </div>
            ))}

            <p style={{ fontSize: 13 }}>
              These are saved enrolment answers,
              not daily tracker averages.
            </p>

            <h3>Weight history — last 30 days</h3>

            {patient.weight_history.length === 0 ? (
              <p>No records available.</p>
            ) : (
              <div
                style={{
                  maxHeight: 240,
                  overflowY: "auto",
                }}
              >
                {patient.weight_history.map(
                  (record, index) => (
                    <div
                      key={index}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        padding: 10,
                        borderBottom:
                          "1px solid #DCE7E0",
                      }}
                    >
                      <span>
                        {formatDate(record.log_date)}
                      </span>

                      <strong>
                        {formatValue(record.weight, "kg")}
                      </strong>
                    </div>
                  )
                )}
              </div>
            )}

            <p>
              Meal scans in the last 30 days:{" "}
              <strong>
                {patient.meal_scans_30d}
              </strong>
            </p>

            <p>
              Days with recorded meal scans:{" "}
              <strong>
                {patient.meal_days_30d}
              </strong>
            </p>
          </div>

          <div style={card}>
            <h2>Reason for consultation</h2>

            <select
              style={field}
              required
              value={reason}
              onChange={(e) =>
                setReason(e.target.value)
              }
            >
              <option value="">
                Select consultation type
              </option>

              {[
                "New GP consultation",
                "GP follow-up consultation",
                "GLP-1 prescription assessment",
                "GLP-1 treatment follow-up",
                "Repeat prescription request",
                "Chronic medication review",
                "Laboratory results review",
                "Medication side effects",
                "Other medical concern",
              ].map((option) => (
                <option
                  key={option}
                  value={option}
                >
                  {option}
                </option>
              ))}
            </select>

            {reason.startsWith("GLP-1") && (
              <p>
                A prescription is subject to assessment
                by a qualified doctor and is not
                guaranteed.
              </p>
            )}

            <label>
              Additional consultation information

              <textarea
                style={field}
                rows={3}
                maxLength={500}
                value={details}
                onChange={(e) =>
                  setDetails(e.target.value)
                }
              />
            </label>

            <label>
              Current symptoms

              <textarea
                style={field}
                rows={3}
                maxLength={500}
                value={symptoms}
                onChange={(e) =>
                  setSymptoms(e.target.value)
                }
              />
            </label>

            <label>
              When did the symptoms start?

              <textarea
                style={field}
                rows={2}
                maxLength={500}
                value={onset}
                onChange={(e) =>
                  setOnset(e.target.value)
                }
              />
            </label>
          </div>

          <div style={card}>
            <h2>Medical history</h2>

            <label>
              Existing medical conditions

              <textarea
                style={field}
                rows={4}
                maxLength={1000}
                value={conditions}
                onChange={(e) =>
                  setConditions(e.target.value)
                }
              />
            </label>

            <label>
              Current medication

              <textarea
                style={field}
                rows={4}
                maxLength={1000}
                value={medications}
                onChange={(e) =>
                  setMedications(e.target.value)
                }
              />
            </label>

            <label>
              Allergies

              <textarea
                style={field}
                rows={3}
                maxLength={1000}
                value={allergies}
                onChange={(e) =>
                  setAllergies(e.target.value)
                }
              />
            </label>
          </div>

          <div style={card}>
            <h2>Consultation summary</h2>

            <p>
              Review the collected information.
              This summary is not a diagnosis.
            </p>

            {summary.map(([heading, value]) => (
              <div
                key={heading}
                style={{
                  padding: "10px 0",
                  borderBottom:
                    "1px solid #DCE7E0",
                  overflowWrap: "anywhere",
                }}
              >
                <strong>{heading}</strong>

                <div>
                  {value || "Not recorded"}
                </div>
              </div>
            ))}
          </div>

          <div style={card}>
            <label>
              <input
                type="checkbox"
                required
                checked={acknowledged}
                onChange={(e) =>
                  setAcknowledged(e.target.checked)
                }
              />

              I confirm this is a fictional test
              consultation.
            </label>
          </div>

          <button
            type="submit"
            style={button}
            disabled={
              !confirmed ||
              !acknowledged ||
              !reason
            }
          >
            Complete consultation preview
          </button>
        </form>
      )}
    </main>
  );
}
