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

export default function AccountPage() {
  const [client, setClient] =
    useState<SupabaseClient | null>(null);

  const [access, setAccess] =
    useState<Access | null>(null);

  const [mode, setMode] =
    useState<"login" | "signup" | "reset">("login");

  const [kind, setKind] =
    useState<"adult" | "guardian" | "teen">("adult");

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

  // Explicit production URLs prevent fallback to another application's Site URL.
  function confirmationUrl() {
    return "https://cal-gpt.com/account?mode=login&kind=" +
      (kind === "guardian" ? "guardian" : "adult");
  }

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
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      setMessage("Supabase configuration is missing.");
      setBusy(false);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const guardian = params.get("kind") === "guardian";
    const reset = params.get("mode") === "reset" || hash.get("type") === "recovery";
    setKind(guardian ? "guardian" : "adult");
    setMode(reset ? "reset" : params.get("mode") === "signup" ||
      (guardian && params.get("mode") !== "login") ? "signup" : "login");

    const sb = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" },
    });
    setClient(sb);
    const { data: listener } = sb.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (event === "PASSWORD_RECOVERY" && session) {
        recoveryEvent = true;
        setRecoveryReady(true);
        setMode("reset");
        setAccess(null);
      }
    });

    void (async () => {
      try {
        const { data, error } = await sb.auth.getSession();
        if (cancelled) return;
        if (error) throw error;
        if (hash.get("error") || params.get("error")) {
          setMessage("This email link is invalid or expired. Request a fresh link.");
          return;
        }
        if (reset || recoveryEvent) {
          setRecoveryReady(Boolean(data.session && (recoveryEvent || hash.get("type") === "recovery")));
          setMode("reset");
          return;
        }
        if (!data.session) return;
        setSignedIn(true);
        setEmail(data.session.user.email || "");
        const status = await sb.rpc("calgpt_account_status_v2");
        if (cancelled) return;
        if (status.error) throw status.error;
        if (!status.data?.state) throw new Error("Missing account status");
        applyAccess(status.data as Access);
      } catch {
        if (!cancelled) setMessage("Unable to complete the email link or retrieve account status. Request a fresh link or retry account status.");
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => { cancelled = true; listener.subscription.unsubscribe(); sb.auth.stopAutoRefresh(); };
  }, []);

  async function refresh() {
    if (!client) return;
    const result = await client.rpc("calgpt_account_status_v2");
    if (result.error) throw result.error;
    if (!result.data?.state) throw new Error("Missing account status");
    applyAccess(result.data as Access);
  }

  async function authenticate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!client || busy || mode === "reset" || (mode === "signup" && (kind === "teen" || !authAck))) return;
    setBusy(true);
    setMessage("");
    try {
      if (mode === "signup") {
        const { data, error } = await client.auth.signUp({
          email: email.trim(), password,
          options: { emailRedirectTo: confirmationUrl() },
        });
        if (error) throw error;
        if (!data.session) {
          setMode("login");
          setMessage("Check your inbox for the confirmation email. Open the newest link, then continue here. If you already have an account, sign in or reset your password.");
          return;
        }
      } else {
        const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
      setSignedIn(true);
      try { await refresh(); }
      catch { setMessage("Signed in, but account status is unavailable. Select Retry account status."); }
    } catch (error) {
      setMessage(authMessage(error));
    } finally {
      setPassword(""); setShowPassword(false); setBusy(false);
    }
  }

  async function sendConfirmation() {
    if (!client || busy) return;
    if (!email.trim()) { setMessage("Enter your email first."); return; }
    setBusy(true); setMessage("");
    try {
      const { error } = await client.auth.resend({ type: "signup", email: email.trim(), options: { emailRedirectTo: confirmationUrl() } });
      if (error) throw error;
      setMessage("If confirmation is still required, a new email will be sent. Use the newest link.");
    } catch (error) { setMessage(authMessage(error)); }
    finally { setBusy(false); }
  }

  async function requestPasswordReset() {
    if (!client || busy) return;
    if (!email.trim()) { setMessage("Enter your email first."); return; }
    setBusy(true); setMessage("");
    try {
      const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo: "https://cal-gpt.com/account?mode=reset" });
      if (error) throw error;
      setMessage("If the account is eligible, a password reset link will be sent. Open the newest email.");
    } catch (error) { setMessage(authMessage(error)); }
    finally { setBusy(false); }
  }

  async function savePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!client || busy || !recoveryReady || password.length < 8) return;
    setBusy(true); setMessage("");
    try {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      await client.auth.signOut({ scope: "local" });
      setRecoveryReady(false); setSignedIn(false); setAccess(null);
      setMode("login"); setPassword(""); setShowPassword(false);
      setMessage("Password updated. Sign in with your new password. Choose caregiver sign-in if applicable.");
    } catch (error) { setMessage(authMessage(error)); }
    finally { setBusy(false); }
  }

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

  async function logout() {
    setBusy(true);

    try {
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
      setMessage(
        "Account service unavailable."
      );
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
    (kind === "adult" &&
      !access?.existing_profile);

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
          {mode === "reset" ? (
            <>
              <h1>Reset password</h1>
              {recoveryReady ? <form onSubmit={savePassword}>
                <label style={label}>New password
                  <input style={field} type={showPassword ? "text" : "password"} required minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />
                </label>
                <button type="button" style={secondary} onClick={() => setShowPassword(v => !v)}>{showPassword ? "Hide password" : "Show password"}</button>
                <button type="submit" style={button} disabled={busy}>Save new password</button>
              </form> : <p>{busy ? "Checking recovery link…" : "This recovery link is missing or expired. Return to sign-in and request a new link."}</p>}
              {!recoveryReady && <button type="button" style={secondary} disabled={busy} onClick={() => { setMode("login"); setPassword(""); setMessage(""); }}>Back to sign in</button>}
            </>
          ) : showTeen ? (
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
                  Sign out first to register
                  using the guardian's own account.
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
            <>
              <h1>
                {mode === "signup"
                  ? (kind === "guardian" ? "Caregiver registration" : "Create your account")
                  : (kind === "guardian" ? "Caregiver sign in" : "Welcome back")}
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
                <label style={label}>Sign in as
                  <select style={field} value={kind === "guardian" ? "guardian" : "adult"} onChange={e => setKind(e.target.value as "adult" | "guardian")}>
                    <option value="adult">Adult</option>
                    <option value="guardian">Parent / legal guardian</option>
                  </select>
                </label>
              )}
              {signedIn ? <>
                <p>Signed in. Complete account status retrieval to continue.</p>
                <button style={button} disabled={busy} onClick={retry}>Retry account status</button>
                <button style={secondary} disabled={busy} onClick={logout}>Sign out</button>
              </> : (mode === "login" || kind !== "teen") && (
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
                      type={showPassword ? "text" : "password"}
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

                  <button type="button" style={secondary} onClick={() => setShowPassword(v => !v)} aria-pressed={showPassword}>
                    {showPassword ? "Hide password" : "Show password"}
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
                        and agree to create my own
                        account.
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
              )}

              {!signedIn && mode === "login" && <>
                <button type="button" style={secondary} disabled={busy || !client} onClick={requestPasswordReset}>Forgot password?</button>
                <button type="button" style={secondary} disabled={busy || !client} onClick={sendConfirmation}>Resend confirmation email</button>
              </>}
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
                          Select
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

                    <label style={label}>
                      Country

                      <input
                        style={field}
                        required
                        value={country}
                        onChange={(e) =>
                          setCountry(e.target.value)
                        }
                      />
                    </label>

                    <label style={label}>
                      Dial code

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
                      only. No child health
                      information is collected.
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
                        ? "Start guardian request"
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
            <>
              <h1>
                Welcome,{" "}
                {access.full_name || "CalGPT member"}
              </h1>

              <p
                style={{
                  color: "#137c61",
                  fontWeight: 700,
                }}
              >
                Account active
              </p>

              <p>
                Registration successful. No routine
                administrator approval is required.
              </p>

              <h2>GP consultations</h2>

              <p>
                Clinical services and live payments
                are not yet connected to this
                registration workflow.
              </p>
            </>
          ) : access.state === "guardian_requested" ? (
            <>
              <h1>Family health account</h1>
              {client && <TeenRegistration client={client} />}
            </>
          ) : access.state ===
            "guardian_required" ? (
            <>
              <h1>Teen registration</h1>

              <p>
                Ask your parent or legal guardian
                to initiate registration with their
                own adult account.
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
          ) : access.state ===
            "pilot_unavailable" ? (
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
            <p
              role="status"
              aria-live="polite"
            >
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

type TeenProfile = { id: string; full_name: string; dob: string; gender: string; relationship: string };

function ClinicalTeenRegistration({ client }: { client: SupabaseClient }) {
  const [profiles, setProfiles] = useState<TeenProfile[] | null>(null);
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [relationship, setRelationship] = useState("");
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState(false);
  const years = dob ? age(dob) : NaN;
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const { data, error } = await client.rpc("calgpt_get_teen_profiles_v1");
        if (error || !Array.isArray(data?.profiles)) throw new Error("Profile retrieval failed");
        if (!cancelled) setProfiles(data.profiles);
      } catch {
        if (!cancelled) setLoadError(true);
      }
    })();
    return () => { cancelled = true; };
  }, [client]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !ack || !Number.isFinite(years) || years < 12 || years > 17) return;
    setBusy(true);
    setMessage("");
    try {
      const { data, error } = await client.rpc("calgpt_submit_teen_registration_v1", {
        p_full_name: name.trim(), p_dob: dob, p_gender: gender,
        p_relationship: relationship, p_acknowledged: ack,
      });
      if (error) throw error;
      if (data?.state === "pending" || data?.state === "approved") {
        setMessage(data.state === "pending" ? "Registration request saved. Authorisation pending." : "An approved request already exists. Sign in again to refresh profiles.");
        setName(""); setDob(""); setGender(""); setRelationship(""); setAck(false);
      } else {
        setMessage("An existing request requires account support.");
      }
    } catch {
      setMessage("Unable to save registration. Check your details and try again.");
    } finally { setBusy(false); }
  }

  return (
    <section>
      <h2>Clinical teen profiles</h2>
      {loadError ? <p>Unable to retrieve profiles. Sign in again to retry.</p> : profiles === null ? <p>Loading profiles...</p> : profiles.length === 0 ? <p>No activated teen profiles yet.</p> : profiles.map(p => (
        <div key={p.id} style={{ ...panel, marginBottom: 12 }}>
          <strong>{p.full_name}</strong>
          <p>Age: {age(p.dob)} years</p>
          <p>Gender: {p.gender}</p>
          <p>Relationship: {p.relationship}</p>
          <p>Profile activated</p>
        </div>
      ))}
      {profiles !== null && !loadError && <>
      <h2>Separate clinical registration (12–17)</h2>
      <p>Use fictional details during testing. Do not enter real adolescent details until the privacy and authorisation workflow is approved.</p>
      <form onSubmit={submit}>
        <label style={label}>Teen full name
          <input style={field} required minLength={2} maxLength={200} value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label style={label}>Date of birth
          <input style={field} required type="date" value={dob} onChange={e => setDob(e.target.value)} />
        </label>
        {dob && Number.isFinite(years) && <p>Calculated age: {years} years</p>}
        <label style={label}>Gender
          <select style={field} required value={gender} onChange={e => setGender(e.target.value)}>
            <option value="">Select gender</option>
            {["Male", "Female", "Other", "Prefer not to say"].map(g => <option key={g}>{g}</option>)}
          </select>
        </label>
        <label style={label}>Relationship to teen
          <select style={field} required value={relationship} onChange={e => setRelationship(e.target.value)}>
            <option value="">Select relationship</option>
            {["Mother", "Father", "Legal guardian"].map(r => <option key={r}>{r}</option>)}
          </select>
        </label>
        <p>Details are stored to process the registration request. Submission does not authorise access to medical records, consultations or prescriptions.</p>
        <label><input type="checkbox" required checked={ack} onChange={e => setAck(e.target.checked)} /> I confirm appropriate authority to submit these details and acknowledge the registration notice.</label>
        <button style={button} type="submit" disabled={busy || !ack || !Number.isFinite(years) || years < 12 || years > 17}>{busy ? "Saving..." : "Submit teen registration"}</button>
      </form>
      {message && <p role="status" aria-live="polite">{message}</p>}
      </>}
    </section>
  );
}


type WellbeingProfile = { id: string; display_name: string; age_band: string };

function TeenRegistration({ client }: { client: SupabaseClient }) {
  const [profiles, setProfiles] = useState<WellbeingProfile[] | null>(null);
  const [selected, setSelected] = useState<WellbeingProfile | null>(null);
  const [nickname, setNickname] = useState("");
  const [ageBand, setAgeBand] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [clinical, setClinical] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoadError(false);
    void (async () => {
      try {
        const { data, error } = await client.rpc("calgpt_list_wellbeing_profiles_v1");
        if (error || !Array.isArray(data?.profiles)) throw new Error("Unable to load");
        if (!cancelled) setProfiles(data.profiles);
      } catch {
        if (!cancelled) { setLoadError(true); setProfiles(null); }
      }
    })();
    return () => { cancelled = true; };
  }, [client, reload]);

  async function registerWellbeing(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !consent || nickname.trim().length < 2 || !["12-14", "15-17"].includes(ageBand)) return;
    setBusy(true); setMessage("");
    try {
      const { data, error } = await client.rpc("calgpt_create_wellbeing_profile_v1", {
        p_display_name: nickname.trim(), p_age_band: ageBand,
        p_consent: consent, p_consent_version: "wellbeing-v1",
      });
      if (error || data?.state !== "wellbeing_active" || !data?.profile?.id) throw new Error("Unable to register");
      const profile = data.profile as WellbeingProfile;
      setProfiles(previous => [...(previous || []).filter(p => p.id !== profile.id), profile]);
      setSelected(profile);
      setNickname(""); setAgeBand(""); setConsent(false);
      setMessage("Wellbeing profile registered successfully.");
    } catch {
      setMessage("Registration could not be completed. Check your details, choose a unique nickname and retry.");
    } finally { setBusy(false); }
  }

  async function removeProfile(p: WellbeingProfile) {
    if (busy || !window.confirm("Remove this wellbeing profile and withdraw consent for its storage?")) return;
    setBusy(true); setMessage("");
    try {
      const { data, error } = await client.rpc("calgpt_remove_wellbeing_profile_v1", { p_id: p.id });
      if (error || data !== true) throw new Error("Unable to remove");
      setProfiles(previous => (previous || []).filter(x => x.id !== p.id));
      setSelected(previous => previous?.id === p.id ? null : previous);
      setMessage("Wellbeing profile removed.");
    } catch { setMessage("Unable to remove profile. Please retry or contact account support."); }
    finally { setBusy(false); }
  }

  if (clinical) return <section>
    <button type="button" style={secondary} onClick={() => setClinical(false)}>Back to wellbeing profiles</button>
    <ClinicalTeenRegistration client={client} />
  </section>;

  if (selected) return <section>
    <p role="status">{message || "Wellbeing profile active"}</p>
    <h2>Welcome, {selected.display_name}</h2>
    <p>Age group: {selected.age_band}</p>
    <p>Explore healthy habits at your own pace.</p>
    {[
      ["🥗", "Food and nutrition", "Enjoy a variety of foods and regular meals that support growth."],
      ["🌿", "Movement", "Find enjoyable activities and move at your own pace."],
      ["🌙", "Sleep", "Build a comfortable bedtime routine and allow enough time for rest."],
      ["💚", "Wellbeing", "Talk to a trusted adult or healthcare professional when you need support."],
    ].map(([icon, title, body]) => <div key={title} style={{ ...panel, marginBottom: 12 }}>
      <h3>{icon} {title}</h3><p>{body}</p>
    </div>)}
    <p>This is a general wellbeing profile. It does not grant medical-record access, clinical treatment or prescribing permissions.</p>
    <button type="button" style={secondary} onClick={() => { setSelected(null); setMessage(""); }}>Back to family profiles</button>
  </section>;

  return <section>
    <h2>My teen wellbeing profiles</h2>
    {loadError ? <>
      <p>Unable to load wellbeing profiles. Confirm the wellbeing registration SQL has been installed.</p>
      <button type="button" style={secondary} onClick={() => setReload(n => n + 1)}>Retry</button>
    </> : profiles === null ? <p>Loading profiles…</p> : <>
      {profiles.length === 0 && <p>No wellbeing profiles yet.</p>}
      {profiles.map(p => <div key={p.id} style={{ ...panel, marginBottom: 12 }}>
        <strong>{p.display_name}</strong><p>Age group: {p.age_band}</p>
        <p>Wellbeing profile active</p>
        <button type="button" style={button} disabled={busy} onClick={() => { setSelected(p); setMessage(""); }}>Open wellbeing profile</button>
        <button type="button" style={secondary} disabled={busy} onClick={() => void removeProfile(p)}>Remove profile / withdraw consent</button>
      </div>)}
      <h2>Register teen wellbeing profile</h2>
      <p>Registration opens general wellbeing resources immediately. Use a nickname, not the teen's full name. Do not enter medical information.</p>
      <form onSubmit={registerWellbeing}>
        <label style={label}>Nickname<input style={field} required minLength={2} maxLength={40} value={nickname} onChange={e => setNickname(e.target.value)} /></label>
        <label style={label}>Age group<select style={field} required value={ageBand} onChange={e => setAgeBand(e.target.value)}>
          <option value="">Select age group</option><option value="12-14">12–14 years</option><option value="15-17">15–17 years</option>
        </select></label>
        <p>CalGPT stores the nickname, age group and consent record under your caregiver account to make this profile available again. You can withdraw consent and remove this wellbeing profile. This does not authorise clinical services or medical-record access.</p>
        <label style={{ display: "flex", alignItems: "flex-start", gap: 9 }}>
          <input type="checkbox" required checked={consent} onChange={e => setConsent(e.target.checked)} />
          I am legally competent to consent to processing this teen's information and consent to its storage for general wellbeing registration.
        </label>
        <button type="submit" style={button} disabled={busy || !consent || nickname.trim().length < 2 || !ageBand}>{busy ? "Registering…" : "Register and open profile"}</button>
      </form>
    </>}
    {message && <p role="status" aria-live="polite">{message}</p>}
    <hr />
    <p>Existing clinical registration requests remain separate and are not automatically approved.</p>
    <button type="button" style={secondary} disabled={busy} onClick={() => setClinical(true)}>Clinical registration / existing requests</button>
  </section>;
}
