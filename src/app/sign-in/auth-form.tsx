"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { authClient } from "../auth-client";
import styles from "./auth.module.css";
import PasswordField from "./password-field";

export type AuthMode = "sign-in" | "sign-up" | "forgot";

export default function AuthForm({
  mode,
  mailEnabled,
  googleEnabled,
  callbackError,
}: {
  mode: AuthMode;
  mailEnabled: boolean;
  googleEnabled: boolean;
  callbackError: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [passwordMismatch, setPasswordMismatch] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(
    callbackError ? "That sign-in could not be completed." : "",
  );
  const signIn = mode === "sign-in";
  const forgot = mode === "forgot";
  const signUp = mode === "sign-up";
  const action = signIn
    ? "Sign in"
    : forgot
      ? "Send reset link"
      : "Create account";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const address = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const confirmPassword = String(data.get("confirmPassword") ?? "");
    setNotice("");
    setError("");
    if (signUp && password !== confirmPassword) {
      setPasswordMismatch(true);
      const confirmation =
        event.currentTarget.elements.namedItem("confirmPassword");
      if (confirmation instanceof HTMLInputElement) confirmation.focus();
      return;
    }
    setPasswordMismatch(false);
    setBusy(true);

    try {
      if (forgot) {
        const result = await authClient.requestPasswordReset({
          email: address,
          redirectTo: "/reset-password",
        });
        if (result.error) throw new Error();
        setNotice(
          "If an account exists for that email, check your inbox for a reset link.",
        );
      } else if (signIn) {
        const result = await authClient.signIn.email({
          email: address,
          password,
        });
        if (!result.error) {
          window.location.assign("/account");
          return;
        }
        setError(
          result.error.status === 429
            ? "Too many attempts. Try again in a minute."
            : "Could not sign in with that email and password.",
        );
      } else {
        const result = await authClient.signUp.email({
          name: String(data.get("name") ?? "").trim(),
          email: address,
          password,
          fetchOptions: { body: { confirmPassword } },
        });
        if (!result.error) {
          window.location.assign("/account");
          return;
        }
        if (result.error.code === "PASSWORD_MISMATCH") {
          setPasswordMismatch(true);
        } else {
          setError(
            result.error.status === 429
              ? "Too many attempts. Try again in a minute."
              : result.error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
                ? "An account already uses this email. Try signing in."
                : "Could not create your account. Try again.",
          );
        }
      }
    } catch {
      setError("That request could not be completed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/account",
        errorCallbackURL: "/sign-in",
      });
      if (result.error) throw new Error();
    } catch {
      setError("Google sign-in could not be started. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.content}>
      <form className={styles.form} onSubmit={submit}>
        {signUp && (
          <label>
            Name
            <input autoComplete="name" name="name" maxLength={100} required />
          </label>
        )}
        <label>
          Email
          <input
            autoComplete="email"
            name="email"
            type="email"
            maxLength={254}
            required
          />
        </label>
        {!forgot && (
          <PasswordField
            label="Password"
            autoComplete={signIn ? "current-password" : "new-password"}
            name="password"
            minLength={signIn ? undefined : 12}
            maxLength={128}
            hint={signUp ? "At least 12 characters." : undefined}
            onInput={signUp ? () => setPasswordMismatch(false) : undefined}
            required
          />
        )}
        {signUp && (
          <PasswordField
            label="Confirm password"
            autoComplete="new-password"
            name="confirmPassword"
            maxLength={128}
            error={passwordMismatch ? "Passwords do not match." : undefined}
            onInput={() => setPasswordMismatch(false)}
            required
          />
        )}
        <button className={styles.primary} disabled={busy} type="submit">
          {busy ? "Please wait…" : action}
        </button>
      </form>
      {signIn && googleEnabled && (
        <button
          className={styles.secondary}
          disabled={busy}
          onClick={signInWithGoogle}
          type="button"
        >
          Continue with Google
        </button>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {notice && <output className={styles.hint}>{notice}</output>}
      <div className={styles.links}>
        {signIn ? (
          <>
            <Link href="/sign-in?mode=sign-up">Create account</Link>
            {mailEnabled && (
              <Link href="/sign-in?mode=forgot">Forgot password?</Link>
            )}
          </>
        ) : (
          <Link href="/sign-in">Back to sign in</Link>
        )}
      </div>
    </div>
  );
}
