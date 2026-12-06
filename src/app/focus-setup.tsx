"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  type Activity,
  activities,
  categories,
  categoryLabel,
} from "./activity-options";
import { authClient } from "./auth-client";
import { formatCountdown, formatTimerSeconds, minuteMs } from "./countdown";
import ActiveTimerDisplay, { TimerReadout } from "./countdown-display";
import {
  breakDurationKey,
  countdownStore,
  durationKey,
  focusModeKey,
  sessionKey,
} from "./countdown-store";
import DurationEditor from "./duration-editor";
import FocusSaveStatus from "./focus-save-status";
import { maxBreakMinutes } from "./post-session-break";
import styles from "./workspace.module.css";

const initialCategories = {
  study: categories.study[0].id,
  work: categories.work[0].id,
};
const focusModes = [
  { value: "countdown", label: "Countdown" },
  { value: "stopwatch", label: "Stopwatch" },
] as const;

export default function FocusSetup() {
  const { data: session } = authClient.useSession();
  const ownerId = session?.user.id;
  const [setup, setSetup] = useState<{
    activity: Activity;
    categoryByActivity: Record<Activity, string>;
  }>({
    activity: "study",
    categoryByActivity: initialCategories,
  });
  const {
    active,
    minutes,
    summary,
    breakMinutes,
    breakResult,
    mode,
    ready,
    recoveryAvailable,
  } = useSyncExternalStore(
    countdownStore.subscribe,
    countdownStore.getSnapshot,
    countdownStore.getServerSnapshot,
  );
  const primaryButton = useRef<HTMLButtonElement>(null);
  const activeBreak = active?.phase === "break" ? active : null;
  const breakId = activeBreak?.id;
  const focus = active?.phase === "break" ? null : active;
  const stopwatchFocus = focus && "mode" in focus;
  const { activity, categoryByActivity } = breakResult
    ? {
        activity: breakResult.activity,
        categoryByActivity: {
          ...setup.categoryByActivity,
          [breakResult.activity]: breakResult.category,
        },
      }
    : setup;

  function changeSetup(changes: Partial<typeof setup>) {
    setSetup({ activity, categoryByActivity, ...changes });
    if (summary || breakResult) countdownStore.dismiss();
  }

  useEffect(() => {
    const sync = () => void countdownStore.dispatch({ type: "sync" });
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === sessionKey ||
        event.key === durationKey ||
        event.key === breakDurationKey ||
        event.key === focusModeKey ||
        event.key === null
      ) {
        sync();
      }
    };
    const onVisibility = () => {
      if (!document.hidden) sync();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", sync);
    document.addEventListener("visibilitychange", onVisibility);
    sync();
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", sync);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (summary || breakId || breakResult) primaryButton.current?.focus();
  }, [summary, breakId, breakResult]);

  function startFocus() {
    const selection = {
      id: globalThis.crypto.getRandomValues(new Uint32Array(4)).join("-"),
      activity,
      category: categoryByActivity[activity],
    };
    void countdownStore.dispatch(
      mode === "stopwatch"
        ? { type: "start-stopwatch", ...selection }
        : { type: "start", minutes, ...selection },
      ownerId,
    );
  }

  function dismissSummary() {
    if (!summary) return;
    changeSetup({
      activity: summary.activity,
      categoryByActivity: {
        ...categoryByActivity,
        [summary.activity]: summary.category,
      },
    });
    void countdownStore.dispatch({
      type: "mode",
      mode: "mode" in summary ? summary.mode : "countdown",
    });
    primaryButton.current?.focus();
  }

  function finishFocus() {
    if (!focus) return;
    void countdownStore.dispatch({
      type: "finish",
      id: focus.id,
      revision: focus.revision,
    });
  }

  const selection = active ?? summary;
  const activityName = activities.find(
    ({ id }) => id === selection?.activity,
  )?.label;
  const selectedCategory = selection
    ? categoryLabel(selection.activity, selection.category)
    : undefined;
  const focusedSeconds = summary ? Math.floor(summary.focusedMs / 1000) : 0;
  const shortDuration = Boolean(summary?.focusedMs && focusedSeconds === 0);
  const focusTime = shortDuration
    ? "Less than 1 second"
    : formatTimerSeconds(focusedSeconds);
  const title = activeBreak
    ? "Break timer"
    : summary
      ? summary.reason === "early"
        ? "Finished early"
        : "Session complete"
      : "Focus timer";
  const status = focus?.phase === "paused" ? "Paused" : focus ? "Focusing" : "";
  const actionLabel = activeBreak
    ? "End break"
    : summary
      ? "Start break"
      : focus?.phase === "paused"
        ? "Resume"
        : focus
          ? "Pause"
          : "Start focus";

  function primaryAction() {
    if (activeBreak) {
      void countdownStore.dispatch({
        type: "end-break",
        id: activeBreak.id,
      });
    } else if (summary) {
      void countdownStore.dispatch({
        type: "start-break",
        focusId: summary.id,
        minutes: breakMinutes,
      });
    } else if (focus) {
      void countdownStore.dispatch({
        type: focus.phase === "running" ? "pause" : "resume",
        id: focus.id,
        revision: focus.revision,
      });
    } else {
      startFocus();
    }
  }

  return (
    <div className={styles.setup}>
      <div className={styles.stageHeader}>
        <h1 className={styles.stageLabel}>{title}</h1>
        {!selection && ready && mode === "countdown" && (
          <DurationEditor
            minutes={minutes}
            onApply={(value) =>
              countdownStore.dispatch({ type: "duration", minutes: value })
            }
          />
        )}
      </div>
      <output className="sr-only">
        {activeBreak || summary ? title : status}
      </output>

      {active ? (
        <ActiveTimerDisplay session={active}>
          {status && <span className={styles.timerHint}>{status}</span>}
        </ActiveTimerDisplay>
      ) : (
        <TimerReadout
          display={
            summary
              ? focusTime
              : mode === "stopwatch"
                ? "00:00"
                : formatCountdown(minutes * minuteMs)
          }
          label={summary ? "Focus time" : "Timer setup"}
          progress={
            summary && "minutes" in summary
              ? summary.focusedMs / (summary.minutes * minuteMs)
              : undefined
          }
          shortDuration={shortDuration}
        >
          {summary ? (
            <span className={styles.timerHint}>Focus time</span>
          ) : (
            <fieldset className={styles.modeSwitch} disabled={!ready}>
              <legend className="sr-only">Timer mode</legend>
              {focusModes.map(({ value, label }) => (
                <label key={value} className={styles.modeChoice}>
                  <input
                    className="sr-only"
                    name="focus-mode"
                    type="radio"
                    value={value}
                    checked={mode === value}
                    onChange={() =>
                      void countdownStore.dispatch({
                        type: "mode",
                        mode: value,
                      })
                    }
                  />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
          )}
        </TimerReadout>
      )}

      <div className={styles.controls}>
        {selection ? (
          <div className={styles.sessionContext}>
            <dl className={styles.sessionDetails}>
              <div>
                <dt>Activity</dt>
                <dd>{activityName}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{selectedCategory}</dd>
              </div>
            </dl>
            {focus && !stopwatchFocus && (
              <button
                className={styles.duration}
                type="button"
                onClick={finishFocus}
              >
                Finish early
              </button>
            )}
            {summary && (
              <DurationEditor
                minutes={breakMinutes}
                maximum={maxBreakMinutes}
                title="Edit break duration"
                triggerLabel={`Edit break (${breakMinutes} min)`}
                onApply={(value) =>
                  countdownStore.dispatch({
                    type: "break-duration",
                    minutes: value,
                  })
                }
              />
            )}
          </div>
        ) : (
          <div className={styles.pickers}>
            <div className={styles.picker}>
              <label htmlFor="focus-activity">Activity</label>
              <div className={styles.pickerControl}>
                <select
                  id="focus-activity"
                  value={activity}
                  onChange={(event) =>
                    changeSetup({
                      activity: event.currentTarget.value as Activity,
                    })
                  }
                >
                  {activities.map(({ id, label }) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className={styles.picker}>
              <label htmlFor="focus-category">Category</label>
              <div className={styles.pickerControl}>
                <select
                  id="focus-category"
                  value={categoryByActivity[activity]}
                  onChange={(event) => {
                    const category = event.currentTarget.value;
                    changeSetup({
                      categoryByActivity: {
                        ...categoryByActivity,
                        [activity]: category,
                      },
                    });
                  }}
                >
                  {categories[activity].map(({ id, label }) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
        <div className={styles.sessionActions}>
          <button
            className={styles.start}
            disabled={!ready}
            onClick={primaryAction}
            ref={primaryButton}
            type="button"
          >
            {actionLabel}
          </button>
          {stopwatchFocus && (
            <button
              className={styles.secondaryAction}
              type="button"
              onClick={finishFocus}
            >
              Finish session
            </button>
          )}
          {summary && (
            <button
              className={styles.secondaryAction}
              type="button"
              onClick={dismissSummary}
            >
              Skip break
            </button>
          )}
        </div>
      </div>
      {breakResult?.completed && (
        <output className={styles.breakComplete}>Break complete</output>
      )}
      {ownerId && (
        <FocusSaveStatus
          key={ownerId}
          ownerId={ownerId}
          completionId={summary?.id}
          visible={!active}
        />
      )}
      {!recoveryAvailable && <RecoveryNotice />}
    </div>
  );
}

function RecoveryNotice() {
  return (
    <output className={styles.recoveryNotice}>
      Reloading may lose this session. Browser storage is unavailable.
    </output>
  );
}
