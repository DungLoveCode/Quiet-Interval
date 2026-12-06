"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { type CSSProperties, useId, useState } from "react";
import { maxMinutes, minMinutes, parseDuration } from "./countdown";
import styles from "./workspace.module.css";

const sliderStep = 5;

export default function DurationEditor({
  minutes,
  onApply,
  maximum = maxMinutes,
  title = "Edit duration",
  triggerLabel = title,
}: {
  minutes: number;
  onApply: (minutes: number) => Promise<void>;
  maximum?: number;
  title?: string;
  triggerLabel?: string;
}) {
  const id = useId();
  const sliderId = `${id}-slider`;
  const fieldId = `${id}-minutes`;
  const helpId = `${id}-help`;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(String(minutes));
  const [lastValidMinutes, setLastValidMinutes] = useState(minutes);
  const [submitted, setSubmitted] = useState(false);
  const parsed = parseDuration(draft, maximum);
  const invalid = submitted && parsed === null;
  const sliderMinutes = Math.max(
    sliderStep,
    Math.round(lastValidMinutes / sliderStep) * sliderStep,
  );
  const progress =
    ((sliderMinutes - sliderStep) / (maximum - sliderStep)) * 100;

  function updateDuration(value: string) {
    setDraft(value);
    const validMinutes = parseDuration(value, maximum);
    if (validMinutes !== null) setLastValidMinutes(validMinutes);
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          updateDuration(String(minutes));
          setSubmitted(false);
        }
        setOpen(nextOpen);
      }}
    >
      <Dialog.Trigger className={styles.duration}>
        {triggerLabel}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.dialogOverlay} />
        <Dialog.Content className={styles.dialogContent}>
          <Dialog.Title className={styles.dialogTitle}>{title}</Dialog.Title>
          <Dialog.Description className={styles.dialogDescription}>
            Apply uses the value in Exact minutes.
          </Dialog.Description>
          <form
            className={styles.durationForm}
            onSubmit={async (event) => {
              event.preventDefault();
              setSubmitted(true);
              if (parsed === null) return;
              await onApply(parsed);
              setOpen(false);
            }}
          >
            <div className={styles.durationPresets}>
              <label htmlFor={sliderId}>5-minute presets</label>
              <input
                id={sliderId}
                aria-valuetext={`${sliderMinutes} minutes`}
                className={styles.durationSlider}
                max={maximum}
                min={sliderStep}
                onChange={(event) => updateDuration(event.currentTarget.value)}
                step={sliderStep}
                style={
                  { "--duration-progress": `${progress}%` } as CSSProperties
                }
                type="range"
                value={sliderMinutes}
              />
              <div className={styles.durationLimits} aria-hidden="true">
                <span>{sliderStep} min</span>
                <span>{maximum} min</span>
              </div>
            </div>
            <div className={styles.durationField}>
              <label htmlFor={fieldId}>Exact minutes</label>
              <div
                className={styles.durationValue}
                data-invalid={invalid || undefined}
              >
                <input
                  id={fieldId}
                  aria-describedby={invalid ? helpId : undefined}
                  aria-invalid={invalid || undefined}
                  inputMode="numeric"
                  value={draft}
                  onChange={(event) =>
                    updateDuration(event.currentTarget.value)
                  }
                />
                <span aria-hidden="true">min</span>
              </div>
              {invalid && (
                <p id={helpId} className={styles.fieldError} role="alert">
                  Enter a whole number from {minMinutes} to {maximum}.
                </p>
              )}
            </div>
            <div className={styles.dialogActions}>
              <Dialog.Close className={styles.secondaryAction}>
                Cancel
              </Dialog.Close>
              <button className={styles.primaryAction} type="submit">
                Apply
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
