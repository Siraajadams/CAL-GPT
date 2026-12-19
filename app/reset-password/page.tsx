
"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  createClient,
  type SupabaseClient,
} from "@supabase/supabase-js";

export default function ResetPasswordPage() {
  const [client, setClient] =
    useState<SupabaseClient | null>(null);

  const [verified, setVerified] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(
    "Verifying your recovery link..."
  );

  useEffect(() => {
    const sb = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: true,
          flowType: "implicit",
        },
      }
    );

    setClient(sb);

    const { data } = sb.auth.onAuthStateChange(
      (event, session) => {
        if (event === "PASSWORD_RECOVERY" && session) {
          setVerified(true);
          setMessage("Enter your new password.");
        }
      }
    );

    return () => data.subscription.unsubscribe();
  }, []);

  async function updatePassword(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!client || !verified || busy) return;

    if (password.length < 12) {
      setMessage(
        "Password must contain at least 12 characters."
      );
      return;
    }

    if (password !== confirm) {
      setMessage("Passwords do not match.");
      return;
    }

    setBusy(true);

    try {
      const { error } = await client.auth.updateUser({
        password,
      });

      if (error) throw error;

      setPassword("");
      setConfirm("");
      setVerified(false);

      await client.auth.signOut({ scope: "global" });

      setMessage("Password updated successfully.");

      window.location.replace("/account");
    } catch {
      setMessage(
        "Unable to complete password recovery. Request a new recovery link if necessary."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main
      style={{
        minHeight: "100dvh",
        background: "#F5F8F4",
        padding: 20,
        fontFamily: "Arial, sans-serif",
        color: "#153E37",
      }}
    >
      <section
        style={{
          maxWidth: 440,
          margin: "40px auto",
          background: "#fff",
          borderRadius: 24,
          padding: 24,
        }}
      >
        <h1>CalGPT</h1>
        <h2>Reset password</h2>

        <p role="status">{message}</p>

        {verified && (
          <form onSubmit={updatePassword}>
            <label>
              New password
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: 14,
                  margin: "10px 0 20px",
                  borderRadius: 12,
                  border: "1px solid #CBD5D1",
                }}
              />
            </label>

            <label>
              Confirm password
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                value={confirm}
                onChange={(e) =>
                  setConfirm(e.target.value)
                }
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: 14,
                  margin: "10px 0 20px",
                  borderRadius: 12,
                  border: "1px solid #CBD5D1",
                }}
              />
            </label>

            <button
              disabled={busy}
              style={{
                width: "100%",
                padding: 14,
                background: "#147D64",
                color: "#fff",
                border: 0,
                borderRadius: 12,
                fontWeight: 700,
              }}
            >
              {busy ? "Updating..." : "Update password"}
            </button>
          </form>
        )}

        {!verified && (
          <p>
            If your recovery link is invalid or expired,
            return to login and request a new link.
          </p>
        )}

        <p>
          <a href="/account">Back to login</a>
        </p>
      </section>
    </main>
  );
}
