"use client";

import { type ComponentPropsWithoutRef, useId, useState } from "react";
import styles from "./auth.module.css";

type PasswordFieldProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "id" | "type"
> & {
  label: string;
  hint?: string;
  error?: string;
};

export default function PasswordField({
  label,
  hint,
  error,
  ...input
}: PasswordFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const [shown, setShown] = useState(false);
  const action = shown ? "Hide" : "Show";
  const description = error ?? hint;

  return (
    <div className={styles.passwordField}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.passwordControl}>
        <input
          {...input}
          id={id}
          type={shown ? "text" : "password"}
          aria-invalid={error ? true : input["aria-invalid"]}
          aria-describedby={description ? messageId : input["aria-describedby"]}
          spellCheck={false}
          autoCapitalize="none"
        />
        <button
          className={styles.passwordToggle}
          type="button"
          aria-controls={id}
          aria-label={`${action} ${label.toLowerCase()}`}
          onClick={() => setShown((current) => !current)}
        >
          {action}
        </button>
      </div>
      {description && (
        <span
          id={messageId}
          className={error ? styles.error : styles.hint}
          role={error ? "alert" : undefined}
        >
          {description}
        </span>
      )}
    </div>
  );
}
