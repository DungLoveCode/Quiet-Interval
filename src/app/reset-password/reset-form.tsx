"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { authClient } from "../auth-client";
import styles from "../sign-in/auth.module.css";
import PasswordField from "../sign-in/password-field";

export default function ResetForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newPassword = String(
      new FormData(event.currentTarget).get("password") ?? "",
    );
    setBusy(true);
    setError("");
    try {
      const result = await authClient.resetPassword({ token, newPassword });
      if (result.error) throw new Error();
      setComplete(true);
    } catch {
      setError(
        "Could not reset your password. Request a new link if this one expired.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (complete) {
    return (
      <output>
        Your password has changed. <Link href="/sign-in">Sign in</Link>.
      </output>
    );
  }
  return (
    <form className={styles.form} onSubmit={submit}>
      <PasswordField
        label="New password"
        name="password"
        autoComplete="new-password"
        minLength={12}
        maxLength={128}
        hint="At least 12 characters."
        required
      />
      <button className={styles.primary} disabled={busy} type="submit">
        {busy ? "Saving…" : "Set password"}
      </button>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
