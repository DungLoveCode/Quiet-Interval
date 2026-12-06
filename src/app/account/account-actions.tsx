"use client";

import { useState } from "react";
import { authClient } from "../auth-client";
import styles from "../sign-in/auth.module.css";

export default function AccountActions({ canDelete }: { canDelete: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error();
      window.location.assign("/");
    } catch {
      setError("Could not sign out. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function requestDeletion() {
    setBusy(true);
    setError("");
    try {
      const result = await authClient.deleteUser({ callbackURL: "/" });
      if (result.error) throw new Error();
      setNotice(
        "Open the link in this browser while signed in to permanently delete your account and saved focus statistics.",
      );
    } catch {
      setError("Could not send the deletion link. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.content}>
      <button
        className={styles.primary}
        disabled={busy}
        onClick={signOut}
        type="button"
      >
        Sign out
      </button>
      {canDelete && !notice && (
        <button
          className={styles.textAction}
          disabled={busy}
          onClick={requestDeletion}
          type="button"
        >
          Email me an account deletion link
        </button>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {notice && <output className={styles.hint}>{notice}</output>}
    </div>
  );
}
