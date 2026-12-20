"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

type Props = {
  client: SupabaseClient;
};

type TeenProfile = {
  id: string;
  full_name: string;
  dob: string;
  gender: string;
  relationship: string;
};

const field = {
  width: "100%" as const,
  boxSizing: "border-box" as const,
  padding: "12px 14px",
  border: "1px solid #c9d8d0",
  borderRadius: 10,
  fontSize: 16,
  margin: "6px 0 15px",
};

const button = {
  ...field,
  background: "#137c61",
  color: "#ffffff",
  border: 0,
  fontWeight: 700,
  cursor: "pointer",
};

function calculateAge(dob: string) {
  if (!dob) return 0;

  const [y, m, d] = dob.split("-").map(Number);

  const today = new Date();

  return (
    today.getFullYear() -
    y -
    Number(
      today.getMonth() + 1 < m ||
      (today.getMonth() + 1 === m &&
        today.getDate() < d)
    )
  );
}

export default function TeenRegistration({
  client,
}: Props) {
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [relationship, setRelationship] = useState("");
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [profiles, setProfiles] =
    useState<TeenProfile[]>([]);

  const years = calculateAge(dob);

  useEffect(() => {
    let cancelled = false;

    async function loadProfiles() {
      const { data, error } = await client.rpc(
        "calgpt_get_teen_profiles_v1"
      );

      if (cancelled) return;

      if (error) {
        setMessage("Unable to retrieve teen profiles.");
        return;
      }

      setProfiles(data?.profiles || []);
    }

    void loadProfiles();

    return () => {
      cancelled = true;
    };
  }, [client]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (busy || !ack) return;

    if (!dob || years < 12 || years > 17) {
      setMessage(
        "Teen registration is for ages 12 to 17."
      );
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const { data, error } = await client.rpc(
        "calgpt_submit_teen_registration_v1",
        {
          p_full_name: name.trim(),
          p_dob: dob,
          p_gender: gender,
          p_relationship: relationship,
          p_acknowledged: ack,
        }
      );

      if (error) throw error;

      if (data?.state === "pending") {
        setSubmitted(true);
        setMessage(
          "Registration request saved. Authorisation is pending."
        );
      } else if (data?.state === "approved") {
        setSubmitted(true);
        setMessage(
          "An approved registration request already exists."
        );
      } else {
        setMessage(
          "An existing request requires account support."
        );
      }

      setName("");
      setDob("");
      setGender("");
      setRelationship("");
      setAck(false);

    } catch {
      setMessage(
        "Unable to save registration. Check your account and try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h2>My teen profiles</h2>

      {profiles.length === 0 ? (
        <p>No activated teen profiles yet.</p>
      ) : (
        profiles.map((profile) => (
          <div
            key={profile.id}
            style={{
              padding: 16,
              marginBottom: 12,
              borderRadius: 12,
              background: "#eaf5ed",
            }}
          >
            <strong>{profile.full_name}</strong>
            <p>Age: {calculateAge(profile.dob)}</p>
            <p>Gender: {profile.gender}</p>
            <p>Profile activated</p>
          </div>
        ))
      )}

      {!submitted && (
        <form onSubmit={submit}>
          <h2>Register a teen</h2>

          <p>
            For adolescents aged 12–17.
          </p>

          <label>Teen full name</label>
          <input
            style={field}
            required
            maxLength={200}
            value={name}
            onChange={(e) =>
              setName(e.target.value)
            }
          />

          <label>Date of birth</label>
          <input
            style={field}
            type="date"
            required
            value={dob}
            onChange={(e) =>
              setDob(e.target.value)
            }
          />

          {dob && (
            <p>
              Calculated age: {years} years
            </p>
          )}

          <label>Gender</label>
          <select
            style={field}
            required
            value={gender}
            onChange={(e) =>
              setGender(e.target.value)
            }
          >
            <option value="">Select gender</option>
            <option>Male</option>
            <option>Female</option>
            <option>Other</option>
            <option>Prefer not to say</option>
          </select>

          <label>Relationship to teen</label>
          <select
            style={field}
            required
            value={relationship}
            onChange={(e) =>
              setRelationship(e.target.value)
            }
          >
            <option value="">Select relationship</option>
            <option>Mother</option>
            <option>Father</option>
            <option>Legal guardian</option>
          </select>

          <p style={{ fontSize: 13 }}>
            These details will be stored to process
            the registration request. Submission
            does not authorise access to medical
            records, consultations or prescriptions.
          </p>

          <label>
            <input
              type="checkbox"
              required
              checked={ack}
              onChange={(e) =>
                setAck(e.target.checked)
              }
            />
            {" "}
            I confirm that I have appropriate
            authority to submit these details
            and acknowledge the registration notice.
          </label>

          <button
            type="submit"
            style={button}
            disabled={
              busy ||
              !ack ||
              years < 12 ||
              years > 17
            }
          >
            {busy
              ? "Saving registration..."
              : "Submit teen registration"}
          </button>
        </form>
      )}

      {message && (
        <p role="status" aria-live="polite">
          {message}
        </p>
      )}

      {submitted && (
        <button
          style={button}
          onClick={() => {
            setSubmitted(false);
            setMessage("");
          }}
        >
          Register another teen
        </button>
      )}
    </section>
  );
}
