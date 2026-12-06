"use client";

import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import {
  formatCountdown,
  formatTimerSeconds,
  minuteMs,
  remainingMs,
} from "./countdown";
import { countdownStore } from "./countdown-store";
import type { ActiveTimer } from "./post-session-break";
import { elapsedStopwatchMs } from "./stopwatch";
import styles from "./workspace.module.css";

export default function ActiveTimerDisplay({
  session,
  children,
}: {
  session: ActiveTimer;
  children?: ReactNode;
}) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (session.phase === "paused") return;

    let timeout: number;
    function refreshReadout() {
      window.clearTimeout(timeout);
      const current = Date.now();
      setNow(current);
      if ("mode" in session) {
        const elapsed = elapsedStopwatchMs(session, current);
        timeout = window.setTimeout(refreshReadout, 1000 - (elapsed % 1000));
        return;
      }
      const remaining = remainingMs(session, current);
      if (!remaining) {
        void countdownStore.dispatch({ type: "sync" });
        return;
      }
      timeout = window.setTimeout(refreshReadout, remaining % 1000 || 1000);
    }

    refreshReadout();
    document.addEventListener("visibilitychange", refreshReadout);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener("visibilitychange", refreshReadout);
    };
  }, [session]);

  if ("mode" in session) {
    return (
      <TimerReadout
        display={formatTimerSeconds(
          Math.floor(elapsedStopwatchMs(session, now) / 1000),
        )}
        label="Elapsed focus time"
      >
        {children}
      </TimerReadout>
    );
  }

  const remaining = remainingMs(session, now);
  return (
    <TimerReadout
      display={formatCountdown(remaining)}
      label={
        session.phase === "break" ? "Break time remaining" : "Time remaining"
      }
      progress={remaining / (session.minutes * minuteMs)}
    >
      {children}
    </TimerReadout>
  );
}

export function TimerReadout({
  display,
  label,
  progress,
  shortDuration,
  children,
}: {
  display: string;
  label: string;
  progress?: number;
  shortDuration?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={styles.readout}>
      <p
        className={styles.timer}
        data-hours={display.length > 5 && !shortDuration ? "" : undefined}
        data-short-duration={shortDuration ? "" : undefined}
        style={{ "--timer-characters": display.length } as CSSProperties}
        role="timer"
        aria-label={label}
      >
        {display}
      </p>
      <div className={styles.timerMeta}>
        {progress !== undefined && (
          <progress
            aria-hidden="true"
            className={styles.track}
            max={1}
            value={progress}
          />
        )}
        {children}
      </div>
    </div>
  );
}
