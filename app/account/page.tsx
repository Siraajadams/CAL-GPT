account/page.tsx"use client";

import {
  useState,
  type FormEvent,
  type CSSProperties,
} from "react";

import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";

type Access = {
  state: "ready" | "submitted" | "not_approved";
  account_status?: string;
  dob?: string;
  guardian_name?: string;
  guardian_relationship?: string;
  guardian_email?: string;
  guardian_mobile?: string;
};

function calculateAge(dob: string) {
  const [y, m, d] = dob.split("-").map(Number);
  const now = new Date();

  return (
    now.getFullYear() -
    y -
    Number(
      now.getMonth() + 1 < m ||
        (now.getMonth() + 1 === m &&
          now.getDate() < d)
    )
  );
}

const field: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: 12,
  margin: "6px 0 15px",
  border: "1px solid #CBD5D1",
  borderRadius: 12,
  fontSize: 16,
  background: "#fff",
  color: "#153E37",
};

const button: CSSProperties = {
  ...field,
  background: "#147D64",
  color: "#fff",
  border: 0,
  fontWeight: 700,
  cursor: "pointer",
};

export default function AccountPage() {
  const [client, setClient] =
    useState<SupabaseClient | null>(null);

  const [access, setAccess] =
    useState<Access | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dob, setDob] = useState("");
  const [name, setName] = useState("");
  const [gender, setGender] = useState("");
  const [mobile, setMobile] = useState("");
  const [country, setCountry] = useState("South Africa");
  const [dial, setDial] = useState("+27");
  const [address, setAddress] = useState("");
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setBusy(true);
    setMessage("");

    let sb: SupabaseClient | null = null;

    try {
      sb = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        }
      );

      const { error } = await sb.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      setPassword("");

      const result = await sb.rpc(
        "calgpt_enrolment_status"
      );

      if (result.error) throw result.error;

      setClient(sb);
      setAccess(result.data as Access);
      setDob(result.data.dob || "");

    } catch {
      if (sb) {
        await sb.auth.signOut({ scope: "local" });
      }

      setMessage(
        "Unable to sign in or verify pilot access."
      );

    } finally {
      setBusy(false);
    }
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!client || access?.state !== "ready") return;

    setBusy(true);
    setMessage("");

    try {
      const { error } = await client.rpc(
        "calgpt_submit_enrolment",
        {
          p_name: name,
          p_dob: dob,
          p_gender: gender,
          p_country: country,
          p_dial_code: dial,
          p_mobile: mobile,
          p_address: address,
          p_acknowledged: ack,
        }
      );

      if (error) throw error;

      setAccess({
        state: "submitted",
        account_status: "pending",
      });

      setName("");
      setMobile("");
      setAddress("");
      setDob("");
      setAck(false);
      setGender("");

      setMessage(
        "Test enrolment saved successfully to Supabase."
      );

    } catch {
      setMessage(
        "Unable to save. Confirm approval and required fields."
      );

    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);

    try {
      await client?.auth.signOut({ scope: "local" });

    } finally {
      setClient(null);
      setAccess(null);
      setPassword("");
      setEmail("");
      setName("");
      setGender("");
      setDob("");
      setMobile("");
      setAddress("");
      setAck(false);
      setMessage("");
      setBusy(false);
    }
  }

  const teen =
    !!dob &&
    calculateAge(dob) >= 12 &&
    calculateAge(dob) < 18;

  return (
    <main
      style={{
        minHeight: "100dvh",
        background: "#F5F8F4",
        color: "#153E37",
        padding: 16,
        boxSizing: "border-box",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <section
        style={{
          maxWidth: 540,
          margin: "20px auto",
          background: "#fff",
          borderRadius: 24,
          padding: 24,
        }}
      >
        <h1 style={{ marginTop: 0 }}>
          CalGPT Secure Enrolment
        </h1>

        <p
          style={{
            background: "#FCEBCB",
            borderRadius: 12,
            padding: 12,
          }}
        >
          Pilot only. Use approved fictional test
          accounts and details.
        </p>

        {!access && (
          <form onSubmit={login}>
            <h2>Patient Login</h2>

            <label>
              Email address
              <input
                style={field}
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
              />
            </label>

            <label>
              Password
              <input
                style={field}
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
              />
            </label>

            <button style={button} disabled={busy}>
              {busy ? "Checking…" : "Login"}
            </button>
          </form>
        )}

        {access?.state === "not_approved" && (
          <p>
            This account has not been approved
            for the enrolment pilot.
          </p>
        )}

        {access?.state === "submitted" && (
          <>
            <h2>Enrolment received</h2>

            <p>
              Account status: {access.account_status}
            </p>

            <p>
              Clinical services are not enabled
              by this pilot.
            </p>
          </>
        )}

        {access?.state === "ready" && (
          <form onSubmit={save}>
            <h2>First-time enrolment</h2>

            <label>
              Date of birth
              <input
                style={field}
                type="date"
                value={dob}
                readOnly
                required
              />
            </label>

            <div
              style={{
                background: teen
                  ? "#EEE7F9"
                  : "#DCEEE0",
                padding: 15,
                borderRadius: 14,
                marginBottom: 18,
                fontWeight: 700,
              }}
            >
              {teen
                ? "Teen Health (12–17 years)"
                : "Adult Health (18+ years)"}

              <p style={{ marginBottom: 0 }}>
                Age: {calculateAge(dob)} years
              </p>
            </div>

            <label>
              Full name
              <input
                style={field}
                required
                maxLength={200}
                value={name}
                onChange={(e) =>
                  setName(e.target.value)
                }
              />
            </label>

            <label>
              Gender
              <select
                style={field}
                required
                value={gender}
                onChange={(e) =>
                  setGender(e.target.value)
                }
              >
                <option value="">
                  Select gender
                </option>

                {[
                  "Male",
                  "Female",
                  "Other",
                  "Prefer not to say",
                ].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>

            <label>
              Country
              <input
                style={field}
                required
                maxLength={100}
                value={country}
                onChange={(e) =>
                  setCountry(e.target.value)
                }
              />
            </label>

            <label>
              Dialling code
              <input
                style={field}
                required
                maxLength={6}
                value={dial}
                onChange={(e) =>
                  setDial(e.target.value)
                }
              />
            </label>

            <label>
              Mobile number
              <input
                style={field}
                type="tel"
                required
                maxLength={30}
                value={mobile}
                onChange={(e) =>
                  setMobile(e.target.value)
                }
              />
            </label>

            <label>
              Address (optional)
              <input
                style={field}
                maxLength={500}
                value={address}
                onChange={(e) =>
                  setAddress(e.target.value)
                }
              />
            </label>

            {teen && (
              <div
                style={{
                  background: "#EEE7F9",
                  padding: 16,
                  borderRadius: 16,
                  marginBottom: 16,
                }}
              >
                <h3>
                  Parent / Guardian / Caregiver
                </h3>

                <label>
                  Full name
                  <input
                    style={field}
                    readOnly
                    value={access.guardian_name || ""}
                  />
                </label>

                <label>
                  Relationship
                  <input
                    style={field}
                    readOnly
                    value={
                      access.guardian_relationship || ""
                    }
                  />
                </label>

                <label>
                  Email address
                  <input
                    style={field}
                    readOnly
                    value={access.guardian_email || ""}
                  />
                </label>

                <label>
                  Mobile number
                  <input
                    style={field}
                    readOnly
                    value={access.guardian_mobile || ""}
                  />
                </label>
              </div>
            )}

            <label
              style={{
                display: "flex",
                gap: 10,
                marginBottom: 16,
                alignItems: "flex-start",
              }}
            >
              <input
                type="checkbox"
                required
                checked={ack}
                onChange={(e) =>
                  setAck(e.target.checked)
                }
              />

              I confirm these are fictional
              test details, not legal consent.
            </label>

            <button style={button} disabled={busy}>
              {busy ? "Saving…" : "Save Enrolment"}
            </button>
          </form>
        )}

        {message && (
          <p role="status" aria-live="polite">
            {message}
          </p>
        )}

        {access && (
          <button
            style={{
              ...button,
              background: "#334155",
            }}
            disabled={busy}
            onClick={logout}
          >
            Logout
          </button>
        )}

        {!access && (
          <a href="/">Back to CalGPT</a>
        )}
      </section>
    </main>
  );
}
