import { defaultMinutes, parseDuration } from "./countdown";
import type { FocusStart } from "./focus-history";
import {
  closeFocusInterval,
  type FocusRecording,
  finishTime,
  makeFocusStart,
  restoreRecording,
} from "./focus-recording";
import { browserTimeZone } from "./focus-statistics";
import { queueFocus, submitFocus } from "./focus-sync";
import {
  type ActiveTimer,
  type BreakResult,
  defaultBreakMinutes,
  type FocusMode,
  type FocusSummary,
  finishBreak,
  maxBreakMinutes,
  parseActiveTimer,
  type TimerCommand,
  transitionTimer,
} from "./post-session-break";

export const sessionKey = "quiet-interval:countdown:v1";
export const durationKey = "quiet-interval:duration:v1";
export const breakDurationKey = "quiet-interval:break-duration:v1";
export const focusModeKey = "quiet-interval:focus-mode:v1";

type StoreState = {
  active: ActiveTimer | null;
  summary: FocusSummary | null;
  breakResult: BreakResult | null;
  minutes: number;
  breakMinutes: number;
  mode: FocusMode;
  ready: boolean;
  recoveryAvailable: boolean;
};

const initialState: StoreState = {
  active: null,
  summary: null,
  breakResult: null,
  minutes: defaultMinutes,
  breakMinutes: defaultBreakMinutes,
  mode: "countdown",
  ready: false,
  recoveryAvailable: true,
};

type CountdownStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type StoreCommand =
  | TimerCommand
  | { type: "duration"; minutes: number }
  | { type: "break-duration"; minutes: number }
  | { type: "mode"; mode: FocusMode };

export function createCountdownStore(
  getStorage: () => CountdownStorage,
  serialize: (change: () => void) => Promise<void> = async (change) => change(),
  now: () => number = Date.now,
  sendStart?: (start: FocusStart) => void,
) {
  let state = initialState;
  let recording: FocusRecording | null = null;
  const listeners = new Set<() => void>();

  function publish(nextState: StoreState) {
    state = nextState;
    for (const listener of listeners) listener();
  }

  function dispatch(command: StoreCommand, ownerId?: string) {
    return serialize(() => {
      let { active, minutes, breakMinutes, mode, recoveryAvailable } = state;
      let storage: CountdownStorage | undefined;
      if (recoveryAvailable) {
        try {
          const candidate = getStorage();
          const storedSession = candidate.getItem(sessionKey);
          const savedSession = parseActiveTimer(storedSession);
          recording =
            savedSession && savedSession.phase !== "break"
              ? restoreRecording(storedSession)
              : null;
          const savedMinutes = parseDuration(
            candidate.getItem(durationKey) ?? "",
          );
          const savedBreakMinutes = parseDuration(
            candidate.getItem(breakDurationKey) ?? "",
            maxBreakMinutes,
          );
          const savedMode = candidate.getItem(focusModeKey);
          active = savedSession;
          minutes = savedMinutes ?? defaultMinutes;
          breakMinutes = savedBreakMinutes ?? defaultBreakMinutes;
          mode = savedMode === "stopwatch" ? "stopwatch" : "countdown";
          storage = candidate;
        } catch {
          recoveryAvailable = false;
        }
      }

      const time = now();
      const next = transitionTimer(
        active,
        state.summary,
        command.type === "duration" ||
          command.type === "break-duration" ||
          command.type === "mode"
          ? { type: "sync" }
          : command,
        time,
      );

      if (active && recording && next.summary) {
        const finishedAt = finishTime(active, next.summary, time);
        const { intervals, ownerId } = closeFocusInterval(
          recording,
          active,
          finishedAt,
        );
        if (intervals.length && next.summary.focusedMs > 0) {
          const persisted = queueFocus(
            storage,
            {
              ownerId,
              id: next.summary.id,
              reason: next.summary.reason,
              finishedAt,
              timeZone: browserTimeZone(),
              intervals,
            },
            time,
          );
          if (!persisted) recoveryAvailable = false;
        }
        recording = null;
      } else if (active && recording && next.active?.phase === "paused") {
        recording = closeFocusInterval(recording, active, time);
      }

      if (command.type === "duration") minutes = command.minutes;
      if (command.type === "break-duration") breakMinutes = command.minutes;

      const previousMode = mode;
      let started: FocusStart | undefined;
      if (command.type === "mode" && !active) mode = command.mode;
      if (
        !active &&
        next.active &&
        next.active.phase !== "break" &&
        (command.type === "start" || command.type === "start-stopwatch")
      ) {
        mode = command.type === "start-stopwatch" ? "stopwatch" : "countdown";
        if (ownerId && sendStart) {
          recording = { ownerId, intervals: [] };
          started = makeFocusStart(next.active, ownerId, time);
        }
      }
      if (next.summary)
        mode = "mode" in next.summary ? next.summary.mode : "countdown";
      if (next.breakResult) mode = next.breakResult.returnMode;

      try {
        if (next.active !== active) {
          if (next.active)
            storage?.setItem(
              sessionKey,
              JSON.stringify({
                ...next.active,
                ...(recording && { recording }),
              }),
            );
          else storage?.removeItem(sessionKey);
        }
        if (command.type === "duration") {
          storage?.setItem(durationKey, String(minutes));
        }
        if (command.type === "break-duration") {
          storage?.setItem(breakDurationKey, String(breakMinutes));
        }
        if (mode !== previousMode) storage?.setItem(focusModeKey, mode);
      } catch {
        recoveryAvailable = false;
      }

      if (started) sendStart?.(started);

      publish({
        active: next.active,
        summary: next.active ? null : (next.summary ?? state.summary),
        breakResult:
          next.active || next.summary
            ? null
            : (next.breakResult ??
              (!active && state.active?.phase === "break"
                ? finishBreak(state.active, time)
                : state.breakResult)),
        minutes,
        breakMinutes,
        mode,
        ready: true,
        recoveryAvailable,
      });
    });
  }

  return {
    dispatch,
    getSnapshot: () => state,
    getServerSnapshot: () => initialState,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dismiss() {
      publish({ ...state, summary: null, breakResult: null });
    },
  };
}

async function serializeInBrowser(change: () => void) {
  let ran = false;
  try {
    if (navigator.locks) {
      await navigator.locks.request(sessionKey, () => {
        ran = true;
        change();
      });
      return;
    }
  } catch (error) {
    if (ran) throw error;
  }
  change();
}

export const countdownStore = createCountdownStore(
  () => window.localStorage,
  serializeInBrowser,
  Date.now,
  (start) => {
    void submitFocus("POST", start).catch(() => {});
  },
);
