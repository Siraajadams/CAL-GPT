"use client";

import {
  useEffect,
  useState,
  type FormEvent,
  type CSSProperties,
} from "react";

import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";

import GPConsultationForm from "./GPConsultationForm";
import PatientDashboard from "./PatientDashboard";

type Access = {
  state:
    | "email_required"
    | "register"
    | "active"
    | "guardian_required"
    | "guardian_requested"
    | "pilot_ready"
    | "pilot_enrol"
    | "pilot_unavailable"
    | "support_required";
  full_name?: string;
  existing_profile?: boolean;
  dob?: string;
};

type PatientRecord = {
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

const field: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px 14px",
  border: "1px solid #c9d8d0",
  borderRadius: 10,
  background: "#fff",
  color: "#173e36",
  fontSize: 16,
  margin: "6px 0 15px",
  fontFamily: "inherit",
};

const button: CSSProperties = {
  ...field,
  background: "#137c61",
  border: 0,
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer",
};

const secondary: CSSProperties = {
  ...button,
  background: "#e4eee8",
  color: "#173e36",
};

const label: CSSProperties = {
  display: "block",
  fontWeight: 600,
  fontSize: 14,
};

const panel: CSSProperties = {
  background: "#fff",
  padding: 22,
  border: "1px solid #dfe8e1",
  borderRadius: 18,
};

const privacyNotice =
  "We use your email and account registration details to manage your CalGPT account. Registration does not authorise a medical consultation, prescription, payment or sharing with a clinician.";

const COUNTRIES = [
  { name: "South Africa", dial: "+27" },
  { name: "Botswana", dial: "+267" },
  { name: "Namibia", dial: "+264" },
  { name: "Zimbabwe", dial: "+263" },
  { name: "Zambia", dial: "+260" },
  { name: "Mozambique", dial: "+258" },
  { name: "Lesotho", dial: "+266" },
  { name: "Eswatini", dial: "+268" },
  { name: "Malawi", dial: "+265" },
  { name: "Kenya", dial: "+254" },
  { name: "Ghana", dial: "+233" },
  { name: "Nigeria", dial: "+234" },
  { name: "United Kingdom", dial: "+44" },
  { name: "Ireland", dial: "+353" },
  { name: "United States", dial: "+1" },
  { name: "Canada", dial: "+1" },
  { name: "Australia", dial: "+61" },
  { name: "New Zealand", dial: "+64" },
  { name: "India", dial: "+91" },
  { name: "United Arab Emirates", dial: "+971" },
  { name: "Saudi Arabia", dial: "+966" },
];

function CountryDropdown({
  country,
  setCountry,
  setDial,
}: {
  country: string;
  setCountry: (value: string) => void;
  setDial: (value: string) => void;
}) {
  return (
    <label style={label}>
      Country
      <select
        style={field}
        required
        value={country}
        onChange={(e) => {
          const selected = COUNTRIES.find(
            (c) => c.name === e.target.value
          );

          setCountry(e.target.value);
          setDial(selected?.dial || "");
        }}
      >
        <option value="">Select country</option>

        {COUNTRIES.map((c) => (
          <option key={c.name} value={c.name}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function DialCodeDropdown({
  dial,
  setDial,
}: {
  dial: string;
  setDial: (value: string) => void;
}) {
  return (
    <label style={label}>
      Dial code
      <select
        style={field}
        required
        value={dial}
        onChange={(e) => setDial(e.target.value)}
      >
        <option value="">Select dial code</option>

        {Array.from(
          new Set(COUNTRIES.map((c) => c.dial))
        ).map((code) => (
          <option key={code} value={code}>
            {code}
          </option>
        ))}
      </select>
    </label>
  );
}

function age(dob: string) {
  const [y, m, d] = dob.split("-").map(Number);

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
    y -
    Number(
      n("month") < m ||
      (n("month") === m && n("day") < d)
    )
  );
}

// MAIN ACCOUNT PAGE

export default function AccountPage() {
  const [client, setClient] =
    useState<SupabaseClient | null>(null);

  const [access, setAccess] =
    useState<Access | null>(null);

  const [mode, setMode] =
    useState<
      "login" | "signup" | "reset" | "verify"
    >("login");

  const [kind, setKind] =
    useState<
      "adult" | "guardian" | "teen"
    >("adult");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  const [dob, setDob] = useState("");
  const [name, setName] = useState("");
  const [gender, setGender] = useState("");
  const [country, setCountry] = useState("South Africa");
  const [dial, setDial] = useState("+27");
  const [mobile, setMobile] = useState("");

  const [ack, setAck] = useState(false);
  const [authAck, setAuthAck] = useState(false);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");

  const [showGP, setShowGP] = useState(false);
  const [showTeen, setShowTeen] = useState(false);

  function applyAccess(data: Access) {
    setAccess(data);
    setDob(data.dob || "");
    setAck(false);
  }

  // EMAIL CONFIRMATION URL

  function confirmationUrl() {
    const url = new URL(
      "/account",
      window.location.origin
    );

    url.searchParams.set("mode", "login");

    url.searchParams.set(
      "kind",
      kind === "guardian" ? "guardian" : "adult"
    );

    return url.toString();
  }

  // SHOW CONFIRMATION SCREEN AFTER REGISTRATION

  function setVerificationScreen() {
    setMode("verify");
    setSignedIn(false);
    setAccess(null);
    setPassword("");
    setShowPassword(false);

    const url = new URL(
      "/account",
      window.location.origin
    );

    url.searchParams.set("mode", "verify");

    url.searchParams.set(
      "kind",
      kind === "guardian" ? "guardian" : "adult"
    );

    url.hash = "";

    window.history.replaceState(
      window.history.state,
      "",
      url
    );
  }

  function returnToSignIn() {
    setMode("login");
    setPassword("");
    setShowPassword(false);
    setMessage("");

    const url = new URL(
      "/account",
      window.location.origin
    );

    url.searchParams.set("mode", "login");

    url.searchParams.set(
      "kind",
      kind === "guardian" ? "guardian" : "adult"
    );

    url.hash = "";

    window.history.replaceState(
      window.history.state,
      "",
      url
    );
  }

  // AUTHENTICATION ERROR MESSAGES

  function authMessage(error: unknown) {
    const code = (error as { code?: string })?.code;

    switch (code) {
      case "invalid_credentials":
        return "Incorrect email or password. If you have an existing account, use Forgot password.";

      case "email_not_confirmed":
        return "Confirm your email first, or select Resend confirmation email.";

      case "weak_password":
        return "Choose a stronger password.";

      case "user_already_exists":
        return "An account may already exist. Sign in or use Forgot password.";

      case "over_email_send_rate_limit":
      case "over_request_rate_limit":
        return "Too many requests. Try again later.";

      case "email_address_not_authorized":
        return "Email delivery is restricted. Contact support.";

      case "otp_expired":
        return "This link has expired. Request a new email.";

      default:
        return "Unable to complete authentication. Try again or contact support.";
    }
  }

  useEffect(() => {
    let cancelled = false;
    let recoveryEvent = false;

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;

    const key =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      setMessage("Supabase configuration is missing.");
      setBusy(false);
      return;
    }

    const params = new URLSearchParams(
      window.location.search
    );

    const hash = new URLSearchParams(
      window.location.hash.slice(1)
    );

    const guardian =
      params.get("kind") === "guardian";

    const reset =
      params.get("mode") === "reset" ||
      hash.get("type") === "recovery";

    setKind(guardian ? "guardian" : "adult");

    setMode(
      reset
        ? "reset"
        : params.get("mode") === "verify"
        ? "verify"
        : params.get("mode") === "signup" ||
          (guardian && params.get("mode") !== "login")
        ? "signup"
        : "login"
    );

    const sb = createClient(url, key, {
      auth: {
        persistSession: true,
        storage: window.sessionStorage,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "implicit",
      },
    });

    setClient(sb);

    const { data: listener } =
      sb.auth.onAuthStateChange((event, session) => {
        if (cancelled) return;

        if (
          event === "PASSWORD_RECOVERY" &&
          session
        ) {
          recoveryEvent = true;
          setRecoveryReady(true);
          setMode("reset");
          setAccess(null);
        }
      });

    void (async () => {
      try {
        const { data, error } =
          await sb.auth.getSession();

        if (cancelled) return;

        if (
          hash.get("error") ||
          params.get("error")
        ) {
          if (!reset) {
            setMode("verify");
          }

          setMessage(
            "This email link is invalid or expired. Request a fresh link."
          );

          return;
        }

        if (error) throw error;

        if (reset || recoveryEvent) {
          setRecoveryReady(
            Boolean(
              data.session &&
              (
                recoveryEvent ||
                hash.get("type") === "recovery"
              )
            )
          );

          setMode("reset");

          return;
        }

        if (!data.session) return;

        setSignedIn(true);
        setEmail(data.session.user.email || "");

        const status = await sb.rpc(
          "calgpt_account_status_v2"
        );

        if (cancelled) return;

        if (status.error) throw status.error;

        if (!status.data?.state) {
          throw new Error("Missing account status");
        }

        if (status.data.state === "guardian_requested") setKind("guardian");
        applyAccess(status.data as Access);

      } catch {
        if (!cancelled) {
          setMessage(
            "Unable to complete the email link or retrieve account status. Request a fresh link or retry account status."
          );
        }
      } finally {
        if (!cancelled) {
          setBusy(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
      sb.auth.stopAutoRefresh();
    };
  }, []);

  async function refresh() {
    if (!client) return;

    const result = await client.rpc(
      "calgpt_account_status_v2"
    );

    if (result.error) throw result.error;

    if (!result.data?.state) {
      throw new Error("Missing account status");
    }

    applyAccess(result.data as Access);
  }

  // REGISTRATION AND LOGIN

  async function authenticate(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (
      !client ||
      busy ||
      mode === "reset" ||
      mode === "verify" ||
      (
        mode === "signup" &&
        (kind === "teen" || !authAck)
      )
    ) {
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      if (mode === "signup") {
        const { data, error } =
          await client.auth.signUp({
            email: email.trim(),
            password,
            options: {
              emailRedirectTo: confirmationUrl(),
            },
          });

        if (error) throw error;

        // CORRECTED REGISTRATION FLOW
        // Do not return to login before email verification.

        if (!data.session) {
          setVerificationScreen();
          setAuthAck(false);
          return;
        }

      } else {
        const { error } =
          await client.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (error) throw error;
      }

      setSignedIn(true);

      try {
        await refresh();
      } catch {
        setMessage(
          "Signed in, but account status is unavailable. Select Retry account status."
        );
      }

    } catch (error) {
      if (
        (error as { code?: string })?.code ===
        "email_not_confirmed"
      ) {
        setVerificationScreen();
      }

      setMessage(authMessage(error));

    } finally {
      setPassword("");
      setShowPassword(false);
      setBusy(false);
    }
  }

  // RESEND CONFIRMATION EMAIL

  async function sendConfirmation() {
    if (!client || busy) return;

    if (!email.trim()) {
      setMessage("Enter your email first.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const { error } =
        await client.auth.resend({
          type: "signup",
          email: email.trim(),
          options: {
            emailRedirectTo: confirmationUrl(),
          },
        });

      if (error) throw error;

      setMessage(
        "If confirmation is still required, a new email will be sent. Use the newest link."
      );

    } catch (error) {
      setMessage(authMessage(error));
    } finally {
      setBusy(false);
    }
  }

  // FORGOT PASSWORD

  async function requestPasswordReset() {
    if (!client || busy) return;

    if (!email.trim()) {
      setMessage("Enter your email first.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const { error } =
        await client.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo:
              "https://cal-gpt.com/account?mode=reset",
          }
        );

      if (error) throw error;

      setMessage(
        "If the account is eligible, a password reset link will be sent. Open the newest email."
      );

    } catch (error) {
      setMessage(authMessage(error));
    } finally {
      setBusy(false);
    }
  }

  // SAVE NEW PASSWORD

  async function savePassword(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (
      !client ||
      busy ||
      !recoveryReady ||
      password.length < 8
    ) {
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const { error } =
        await client.auth.updateUser({
          password,
        });

      if (error) throw error;

      await client.auth.signOut({
        scope: "local",
      });

      setRecoveryReady(false);
      setSignedIn(false);
      setAccess(null);
      setMode("login");
      setPassword("");
      setShowPassword(false);

      setMessage(
        "Password updated. Sign in with your new password. Choose caregiver sign-in if applicable."
      );

    } catch (error) {
      setMessage(authMessage(error));
    } finally {
      setBusy(false);
    }
  }

  // COMPLETE PATIENT REGISTRATION

  async function register(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!client || busy || !ack || !access) {
      return;
    }

    const years = age(dob);

    if (
      !Number.isFinite(years) ||
      years < 18 ||
      years > 120
    ) {
      setMessage(
        "Enter the adult account holder's date of birth."
      );

      return;
    }

    setBusy(true);
    setMessage("");

    try {
      if (access.state === "pilot_enrol") {
        const result = await client.rpc(
          "calgpt_submit_enrolment",
          {
            p_name: name,
            p_dob: dob,
            p_gender: gender,
            p_country: country,
            p_dial_code: dial,
            p_mobile: mobile,
            p_address: "",
            p_acknowledged: ack,
          }
        );

        if (result.error) throw result.error;

        await refresh();

      } else if (
        access.state === "register" &&
        kind !== "teen"
      ) {
        const result = await client.rpc(
          "calgpt_register_account_v2",
          {
            p_kind: kind,
            p_dob: dob,
            p_name: name,
            p_gender: gender,
            p_country: country,
            p_dial_code: dial,
            p_mobile: mobile,
            p_acknowledged: ack,
            p_privacy_version: "account-v1",
          }
        );

        if (result.error) throw result.error;

        applyAccess(result.data as Access);
      }

      setName("");
      setGender("");
      setMobile("");
      setAck(false);

    } catch {
      setMessage(
        "Unable to complete registration. Confirm your details and email."
      );
    } finally {
      setBusy(false);
    }
  }

  // LOGOUT

  async function logout() {
    setBusy(true);

    try {
      window.sessionStorage.removeItem("calgpt.selectedDependent");
      await client?.auth.signOut({
        scope: "local",
      });

    } finally {
      setAccess(null);
      setSignedIn(false);
      setRecoveryReady(false);
      setShowPassword(false);
      setShowGP(false);
      setShowTeen(false);
      setEmail("");
      setPassword("");
      setDob("");
      setName("");
      setGender("");
      setMobile("");
      setAck(false);
      setAuthAck(false);
      setMode("login");
      setKind("adult");
      setMessage("");
      setBusy(false);
    }
  }

  async function retry() {
    if (busy) return;

    setBusy(true);
    setMessage("");

    try {
      await refresh();
    } catch {
      setMessage("Account service unavailable.");
    } finally {
      setBusy(false);
    }
  }

  if (
    showGP &&
    client &&
    access?.state === "pilot_ready"
  ) {
    return (
      <GPConsultationForm
        authenticatedClient={client}
        onBack={() => setShowGP(false)}
      />
    );
  }

  const pilotEnrol =
    access?.state === "pilot_enrol";

  const registering =
    access?.state === "register" || pilotEnrol;

  const needsFields =
    pilotEnrol ||
    (kind === "adult" && !access?.existing_profile);

  return (
    <main
      style={{
        minHeight: "100dvh",
        background: "#f4f8f4",
        padding: "26px 16px",
        boxSizing: "border-box",
        color: "#173e36",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: 540,
          margin: "0 auto",
        }}
      >
        <div
          style={{
            fontSize: 25,
            fontWeight: 800,
            marginBottom: 16,
          }}
        >
          CalGPT
        </div>

        <section style={panel}>

          {/* PASSWORD RESET SCREEN */}

          {busy && !signedIn && !access && mode === "login" ? (
            <p role="status">Restoring your CalGPT session...</p>
          ) : mode === "reset" ? (
            <>
              <h1>Reset password</h1>

              {recoveryReady ? (
                <form onSubmit={savePassword}>
                  <label style={label}>
                    New password

                    <input
                      style={field}
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                    />
                  </label>

                  <button
                    type="button"
                    style={secondary}
                    onClick={() =>
                      setShowPassword((v) => !v)
                    }
                  >
                    {showPassword
                      ? "Hide password"
                      : "Show password"}
                  </button>

                  <button
                    type="submit"
                    style={button}
                    disabled={busy}
                  >
                    Save new password
                  </button>
                </form>
              ) : (
                <p>
                  {busy
                    ? "Checking recovery link..."
                    : "This recovery link is missing or expired. Return to sign-in and request a new link."}
                </p>
              )}

              {!recoveryReady && (
                <button
                  type="button"
                  style={secondary}
                  disabled={busy}
                  onClick={() => {
                    setMode("login");
                    setPassword("");
                    setMessage("");
                  }}
                >
                  Back to sign in
                </button>
              )}
            </>

          ) : mode === "verify" &&
              !signedIn &&
              !access ? (

            // NEW EMAIL CONFIRMATION SCREEN

            <>
              <div
                style={{
                  fontSize: 42,
                }}
                aria-hidden="true"
              >
                ✉️
              </div>

              <h1>Confirm your email address</h1>

              <p>
                One more step before you can sign in.
                Check your inbox for the CalGPT confirmation
                email and open the newest verification link.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendConfirmation();
                }}
              >
                <label style={label}>
                  Email address

                  <input
                    style={field}
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    disabled={busy}
                    onChange={(e) =>
                      setEmail(e.target.value)
                    }
                  />
                </label>

                <p style={{ fontSize: 14 }}>
                  If you cannot find the email, check
                  your spam or junk folder, or request
                  a new link.
                </p>

                <button
                  style={button}
                  type="submit"
                  disabled={
                    busy ||
                    !client ||
                    !email.trim()
                  }
                >
                  {busy
                    ? "Please wait..."
                    : "Resend confirmation email"}
                </button>
              </form>

              <button
                type="button"
                style={secondary}
                disabled={busy}
                onClick={returnToSignIn}
              >
                I have confirmed my email — Sign in
              </button>
            </>

          ) : showTeen ? (

            // TEEN WELLBEING

            <>
              <h1>Teen wellbeing</h1>

              <p>
                Explore general wellbeing without
                entering personal or medical details.
              </p>

              <ul>
                <li>Enjoyable everyday movement</li>
                <li>Rest and sleep</li>
                <li>Hydration</li>
                <li>Body confidence and support</li>
              </ul>

              <p>
                Ask your parent or legal guardian
                to start the registration request.
              </p>

              {!access ? (
                <button
                  style={button}
                  onClick={() => {
                    setShowTeen(false);
                    setKind("guardian");
                    setMode("signup");
                    setAuthAck(false);
                  }}
                >
                  Parent or guardian registration
                </button>
              ) : (
                <p>
                  Sign out first to register using
                  the guardian's own account.
                </p>
              )}

              <button
                style={secondary}
                onClick={() => setShowTeen(false)}
              >
                Back
              </button>
            </>

          ) : !access ? (

            // LOGIN AND ACCOUNT CREATION

            <>
              <h1>
                {mode === "signup"
                  ? kind === "guardian"
                    ? "Caregiver registration"
                    : "Create your account"
                  : kind === "guardian"
                  ? "Caregiver sign in"
                  : "Welcome back"}
              </h1>

              {mode === "signup" && (
                <>
                  <label style={label}>
                    Registration type

                    <select
                      style={field}
                      value={kind}
                      onChange={(e) => {
                        setKind(
                          e.target.value as typeof kind
                        );

                        setAuthAck(false);
                      }}
                    >
                      <option value="adult">
                        Adult (18+)
                      </option>

                      <option value="teen">
                        Teen (12–17)
                      </option>

                      <option value="guardian">
                        Parent / legal guardian
                      </option>
                    </select>
                  </label>

                  {kind === "teen" && (
                    <button
                      style={button}
                      onClick={() => setShowTeen(true)}
                    >
                      Continue to teen wellbeing
                    </button>
                  )}
                </>
              )}

              {mode === "login" && !signedIn && (
                <label style={label}>
                  Sign in as

                  <select
                    style={field}
                    value={
                      kind === "guardian"
                        ? "guardian"
                        : "adult"
                    }
                    onChange={(e) =>
                      setKind(
                        e.target.value as
                          | "adult"
                          | "guardian"
                      )
                    }
                  >
                    <option value="adult">
                      Adult
                    </option>

                    <option value="guardian">
                      Parent / legal guardian
                    </option>
                  </select>
                </label>
              )}

              {signedIn ? (
                <>
                  <p>
                    Signed in. Complete account
                    status retrieval to continue.
                  </p>

                  <button
                    style={button}
                    disabled={busy}
                    onClick={retry}
                  >
                    Retry account status
                  </button>

                  <button
                    style={secondary}
                    disabled={busy}
                    onClick={logout}
                  >
                    Sign out
                  </button>
                </>
              ) : (
                (mode === "login" ||
                  kind !== "teen") && (
                  <form onSubmit={authenticate}>
                    <label style={label}>
                      Email

                      <input
                        style={field}
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) =>
                          setEmail(e.target.value)
                        }
                      />
                    </label>

                    <label style={label}>
                      Password

                      <input
                        style={field}
                        type={
                          showPassword
                            ? "text"
                            : "password"
                        }
                        required
                        minLength={
                          mode === "signup"
                            ? 8
                            : undefined
                        }
                        autoComplete={
                          mode === "signup"
                            ? "new-password"
                            : "current-password"
                        }
                        value={password}
                        onChange={(e) =>
                          setPassword(e.target.value)
                        }
                      />
                    </label>

                    <button
                      type="button"
                      style={secondary}
                      onClick={() =>
                        setShowPassword((v) => !v)
                      }
                      aria-pressed={showPassword}
                    >
                      {showPassword
                        ? "Hide password"
                        : "Show password"}
                    </button>

                    {mode === "signup" && (
                      <>
                        <p style={{ fontSize: 13 }}>
                          {privacyNotice}
                        </p>

                        <label>
                          <input
                            type="checkbox"
                            required
                            checked={authAck}
                            onChange={(e) =>
                              setAuthAck(
                                e.target.checked
                              )
                            }
                          />

                          I am at least 18 years old
                          and agree to create my
                          own account.
                        </label>
                      </>
                    )}

                    <button
                      style={button}
                      type="submit"
                      disabled={
                        busy ||
                        !client ||
                        (mode === "signup" &&
                          !authAck)
                      }
                    >
                      {busy
                        ? "Please wait..."
                        : mode === "signup"
                        ? "Create account"
                        : "Sign in"}
                    </button>
                  </form>
                )
              )}

              {!signedIn && mode === "login" && (
                <>
                  <button
                    type="button"
                    style={secondary}
                    disabled={busy || !client}
                    onClick={requestPasswordReset}
                  >
                    Forgot password?
                  </button>

                  <button
                    type="button"
                    style={secondary}
                    disabled={busy || !client}
                    onClick={sendConfirmation}
                  >
                    Resend confirmation email
                  </button>
                </>
              )}

              <button
                style={secondary}
                disabled={busy || signedIn}
                onClick={() => {
                  setMode(
                    mode === "login"
                      ? "signup"
                      : "login"
                  );

                  setPassword("");
                  setMessage("");
                  setAuthAck(false);
                }}
              >
                {mode === "login"
                  ? "New to CalGPT? Register"
                  : "Already registered? Sign in"}
              </button>

              <button
                style={secondary}
                onClick={() => setShowTeen(true)}
              >
                Teen wellbeing
              </button>
            </>

          ) : registering ? (

            // COMPLETE REGISTRATION

            <>
              <h1>
                {pilotEnrol
                  ? "Complete test enrolment"
                  : "Complete registration"}
              </h1>

              {!pilotEnrol && (
                <label style={label}>
                  Account type

                  <select
                    style={field}
                    value={
                      kind === "teen"
                        ? "guardian"
                        : kind
                    }
                    onChange={(e) => {
                      setKind(
                        e.target.value as typeof kind
                      );

                      setAck(false);
                    }}
                  >
                    <option value="adult">
                      Adult account
                    </option>

                    <option value="guardian">
                      Parent / guardian request
                    </option>
                  </select>
                </label>
              )}

              <form onSubmit={register}>
                <label style={label}>
                  Date of birth

                  <input
                    style={field}
                    type="date"
                    required
                    value={dob}
                    readOnly={
                      pilotEnrol ||
                      Boolean(
                        access.existing_profile &&
                        access.dob
                      )
                    }
                    onChange={(e) =>
                      setDob(e.target.value)
                    }
                  />
                </label>

                {needsFields && (
                  <>
                    <label style={label}>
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

                    <label style={label}>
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
                        ].map((item) => (
                          <option key={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </label>

                    <CountryDropdown
                      country={country}
                      setCountry={setCountry}
                      setDial={setDial}
                    />

                    <DialCodeDropdown
                      dial={dial}
                      setDial={setDial}
                    />

                    <label style={label}>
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
                  </>
                )}

                {access.existing_profile &&
                  kind === "adult" && (
                    <p>
                      Existing health and lifestyle
                      records will be retained.
                    </p>
                  )}

                <p style={{ fontSize: 13 }}>
                  {pilotEnrol
                    ? "Fictional pilot details only."
                    : privacyNotice}
                </p>

                {kind === "guardian" &&
                  !pilotEnrol && (
                    <p>
                      Enter your own adult details
                      only. No child health information
                      is collected.
                    </p>
                  )}

                <label>
                  <input
                    type="checkbox"
                    checked={ack}
                    required
                    onChange={(e) =>
                      setAck(e.target.checked)
                    }
                  />

                  {pilotEnrol
                    ? "I confirm this is fictional test enrolment."
                    : "I confirm I am an adult and accept the registration notice."}
                </label>

                <button
                  style={button}
                  type="submit"
                  disabled={busy || !ack}
                >
                  {busy
                    ? "Saving..."
                    : pilotEnrol
                    ? "Save test enrolment"
                    : kind === "guardian"
                    ? "Continue to patient registration"
                    : "Activate my account"}
                </button>
              </form>
            </>

          ) : access.state === "pilot_ready" ? (

            <>
              <h1>
                Welcome,{" "}
                {access.full_name || "Test patient"}
              </h1>

              <p
                style={{
                  color: "#137c61",
                  fontWeight: 700,
                }}
              >
                Test profile ready
              </p>

              <button
                style={button}
                onClick={() => setShowGP(true)}
              >
                Open GP consultation preview
              </button>
            </>

          ) : access.state === "active" ? (

            // EXISTING ADULT DASHBOARD

            <>
              {client && (
                <AdultPatientRecord
                  client={client}
                />
              )}
            </>

          ) : access.state === "guardian_requested" ? (

            // EXISTING CAREGIVER DASHBOARD

            <>
              {client && (
                <TeenRegistration client={client} />
              )}
            </>

          ) : access.state === "guardian_required" ? (

            <>
              <h1>Teen registration</h1>

              <p>
                Ask your parent or legal guardian
                to initiate registration with
                their own adult account.
              </p>

              <button
                style={secondary}
                onClick={() => setShowTeen(true)}
              >
                Teen wellbeing
              </button>
            </>

          ) : access.state === "email_required" ? (

            <>
              <h1>Confirm your email</h1>

              <p>
                Open your email confirmation link
                and sign in again.
              </p>
            </>

          ) : access.state === "pilot_unavailable" ? (

            <>
              <h1>Test profile unavailable</h1>

              <p>
                Your existing fictional pilot
                eligibility is expired, incomplete
                or restricted.
              </p>

              <button
                style={secondary}
                onClick={retry}
              >
                Refresh test status
              </button>
            </>

          ) : (

            <>
              <h1>Account support required</h1>

              <p>
                Existing restricted or conflicting
                account details have been retained.
              </p>
            </>
          )}

          {message && (
            <p role="status" aria-live="polite">
              {message}
            </p>
          )}

          {access && (
            <button
              style={secondary}
              type="button"
              disabled={busy}
              onClick={logout}
            >
              Sign out
            </button>
          )}
        </section>
      </div>
    </main>
  );
}

// ADULT PATIENT DASHBOARD

function AdultPatientRecord({
  client,
}: {
  client: SupabaseClient;
}) {
  const [records, setRecords] =
    useState<PatientRecord[] | null>(null);

  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const { data, error } =
          await client.rpc(
            "calgpt_patient_demographics_v1"
          );

        if (
          error ||
          !Array.isArray(data?.profiles)
        ) {
          throw new Error("Load failed");
        }

        if (!cancelled) {
          setRecords(data.profiles);
        }

      } catch {
        if (!cancelled) {
          setError(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [client]);

  if (error) {
    return (
      <p>
        Unable to load patient demographics.
        Sign in again or contact support.
      </p>
    );
  }

  if (records === null) {
    return <p>Loading patient record...</p>;
  }

  const adults = records.filter(
    (p) =>
      Number(p.age) >= 18 &&
      !p.guardian_name
  );

  if (adults.length !== 1) {
    return (
      <p>
        Unable to identify a unique adult patient
        record. Sign in with the correct account
        or contact support.
      </p>
    );
  }

  return (
    <PatientDashboard
      key={adults[0].id}
      patient={adults[0]}
      client={client}
    />
  );
}

// CAREGIVER AND TEEN REGISTRATION

function TeenRegistration({
  client,
}: {
  client: SupabaseClient;
}) {
  const [records, setRecords] =
    useState<PatientRecord[] | null>(null);

  const [selected, setSelected] =
    useState<PatientRecord | null>(null);

  const [first, setFirst] = useState("");
  const [surname, setSurname] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [country, setCountry] = useState("South Africa");
  const [dial, setDial] = useState("+27");
  const [mobile, setMobile] = useState("");
  const [address, setAddress] = useState("");
  const [guardian, setGuardian] = useState("");
  const [relationship, setRelationship] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);

  const years = dob ? age(dob) : NaN;

  useEffect(() => {
    let cancelled = false;

    setFailed(false);

    void (async () => {
      try {
        const { data, error } =
          await client.rpc(
            "calgpt_patient_demographics_v1"
          );

        if (
          error ||
          !Array.isArray(data?.profiles)
        ) {
          throw new Error("Load failed");
        }

        if (!cancelled) {
          setRecords(data.profiles);
          const params = new URLSearchParams(window.location.search);
          if (params.get("consultation_id") &&
              ["return", "cancelled"].includes(params.get("payment") || "")) {
            const savedId = window.sessionStorage.getItem("calgpt.selectedDependent");
            const restored = (data.profiles as PatientRecord[]).find(
              (p) => p.id === savedId
            );
            if (restored) setSelected(restored);
          }
        }

      } catch {
        if (!cancelled) {
          setFailed(true);
          setRecords(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [client, reload]);

  async function register(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (
      busy ||
      !consent ||
      !Number.isFinite(years) ||
      years < 12 ||
      years > 17
    ) {
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const { data, error } =
        await client.rpc(
          "calgpt_register_dependent_v1",
          {
            p_name:
              `${first.trim()} ${surname.trim()}`.trim(),

            p_dob: dob,
            p_gender: gender,
            p_country: country,
            p_dial_code: dial,
            p_mobile: mobile,
            p_address: address,
            p_guardian_name: guardian,
            p_relationship: relationship,
            p_consent: consent,
            p_consent_version:
              "dependent-registration-v1",
          }
        );

      if (
        error ||
        data?.state !== "registered" ||
        !Array.isArray(data.profiles) ||
        data.profiles.length !== 1
      ) {
        throw new Error("Register failed");
      }

      const p = data.profiles[0] as PatientRecord;

      setRecords((prev) => [
        ...(prev || []).filter(
          (r) => r.id !== p.id
        ),
        p,
      ]);

      window.sessionStorage.setItem("calgpt.selectedDependent", p.id);
      setSelected(p);
      setFirst("");
      setSurname("");
      setDob("");
      setGender("");
      setConsent(false);

      setMessage(
        "Patient registered successfully."
      );

    } catch {
      setMessage(
        "Unable to complete patient registration. Check the required details and contact support if the error continues."
      );
    } finally {
      setBusy(false);
    }
  }

  async function revoke(p: PatientRecord) {
    if (
      busy ||
      !window.confirm(
        "Withdraw caregiver access to this patient profile? The patient record will be retained."
      )
    ) {
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const { data, error } =
        await client.rpc(
          "calgpt_revoke_dependent_access_v1",
          {
            p_id: p.id,
          }
        );

      if (error || data !== true) {
        throw new Error("Failed");
      }

      setRecords((prev) =>
        (prev || []).filter((r) => r.id !== p.id)
      );

      window.sessionStorage.removeItem("calgpt.selectedDependent");
      setSelected(null);

      setMessage(
        "Caregiver access withdrawn."
      );

    } catch {
      setMessage(
        "Unable to withdraw access. Contact support."
      );
    } finally {
      setBusy(false);
    }
  }

  if (selected) {
    return (
      <section>
        {message && (
          <p role="status" aria-live="polite">
            {message}
          </p>
        )}

        <PatientDashboard
          key={selected.id}
          patient={selected}
          client={client}
          busy={busy}
          onBack={() => {
            window.sessionStorage.removeItem("calgpt.selectedDependent");
            setSelected(null);
            setMessage("");
          }}
          onWithdraw={() => {
            void revoke(selected);
          }}
        />
      </section>
    );
  }

  if (failed) {
    return (
      <section>
        <p>
          Unable to load patient records.
          Confirm patient registration SQL
          is installed.
        </p>

        <button
          type="button"
          style={secondary}
          onClick={() =>
            setReload((n) => n + 1)
          }
        >
          Retry
        </button>
      </section>
    );
  }

  if (records === null) {
    return <p>Loading patients...</p>;
  }

  return (
    <section>
      <h2>My patients</h2>

      {records.length === 0 && (
        <p>No patients registered yet.</p>
      )}

      {records.map((p) => (
        <div
          key={p.id}
          style={{
            ...panel,
            marginBottom: 12,
          }}
        >
          <strong>{p.full_name}</strong>

          <p>{p.age} years</p>

          <button
            type="button"
            style={button}
            onClick={() => {
              window.sessionStorage.setItem("calgpt.selectedDependent", p.id);
              setSelected(p);
              setMessage("");
            }}
          >
            Open CalGPT dashboard
          </button>
        </div>
      ))}

      <h2>Register a teen patient (12–17)</h2>

      <form onSubmit={register}>
        <label style={label}>
          First name

          <input
            style={field}
            required
            maxLength={100}
            value={first}
            onChange={(e) =>
              setFirst(e.target.value)
            }
          />
        </label>

        <label style={label}>
          Surname

          <input
            style={field}
            required
            maxLength={100}
            value={surname}
            onChange={(e) =>
              setSurname(e.target.value)
            }
          />
        </label>

        <label style={label}>
          Date of birth

          <input
            style={field}
            type="date"
            required
            value={dob}
            onChange={(e) =>
              setDob(e.target.value)
            }
          />
        </label>

        {Number.isFinite(years) && (
          <p>
            Age: {years} years

            {years < 12 || years > 17
              ? " — teen registration is for ages 12–17"
              : ""}
          </p>
        )}

        <label style={label}>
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

        <CountryDropdown
          country={country}
          setCountry={setCountry}
          setDial={setDial}
        />

        <label style={label}>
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

        <label style={label}>
          Caregiver full name

          <input
            style={field}
            required
            minLength={2}
            maxLength={200}
            value={guardian}
            onChange={(e) =>
              setGuardian(e.target.value)
            }
          />
        </label>

        <label style={label}>
          Relationship

          <select
            style={field}
            required
            value={relationship}
            onChange={(e) =>
              setRelationship(e.target.value)
            }
          >
            <option value="">
              Select relationship
            </option>

            {[
              "Mother",
              "Father",
              "Legal guardian",
              "Other legally authorised caregiver",
            ].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "90px 1fr",
            gap: 10,
          }}
        >
          <DialCodeDropdown
            dial={dial}
            setDial={setDial}
          />

          <label style={label}>
            Caregiver mobile

            <input
              style={field}
              type="tel"
              required
              minLength={5}
              maxLength={30}
              value={mobile}
              onChange={(e) =>
                setMobile(e.target.value)
              }
            />
          </label>
        </div>

        <p>
          These details create a patient demographic
          record linked to your caregiver account.
          They do not authorise treatment or access
          to confidential clinical records. You can
          withdraw caregiver access; contact CalGPT
          for data access or correction requests.
        </p>

        <label
          style={{
            display: "flex",
            gap: 9,
            alignItems: "flex-start",
          }}
        >
          <input
            type="checkbox"
            required
            checked={consent}
            onChange={(e) =>
              setConsent(e.target.checked)
            }
          />

          I confirm that I have lawful authority to
          consent to the processing of this teen's
          information for patient registration,
          and I consent to this registration.
        </label>

        <button
          type="submit"
          style={button}
          disabled={
            busy ||
            !consent ||
            !Number.isFinite(years) ||
            years < 12 ||
            years > 17
          }
        >
          {busy
            ? "Registering..."
            : "Register patient and open dashboard"}
        </button>
      </form>

      {message && (
        <p role="status" aria-live="polite">
          {message}
        </p>
      )}
    </section>
  );
}
