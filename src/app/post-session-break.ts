import { type Activity, categoryLabel } from "./activity-options";
import {
  type CountdownCommand,
  type CountdownSession,
  type CountdownSummary,
  minMinutes,
  minuteMs,
  parseSession,
  remainingMs,
  transitionCountdown,
} from "./countdown";
import {
  parseStopwatch,
  type StartStopwatch,
  type StopwatchSession,
  type StopwatchSummary,
  transitionStopwatch,
} from "./stopwatch";

export const defaultBreakMinutes = 5;
export const maxBreakMinutes = 30;

export type FocusMode = "countdown" | "stopwatch";
export type FocusSummary = CountdownSummary | StopwatchSummary;

export type BreakSession = {
  id: string;
  phase: "break";
  minutes: number;
  deadline: number;
  activity: Activity;
  category: string;
  returnMode: FocusMode;
};

export type ActiveTimer = CountdownSession | StopwatchSession | BreakSession;
export type BreakResult = Pick<
  BreakSession,
  "activity" | "category" | "returnMode"
> & {
  completed: boolean;
};
export type TimerCommand =
  | CountdownCommand
  | StartStopwatch
  | { type: "start-break"; focusId: string; minutes: number }
  | { type: "end-break"; id: string };

export function finishBreak(session: BreakSession, now: number): BreakResult {
  return {
    activity: session.activity,
    category: session.category,
    returnMode: session.returnMode,
    completed: remainingMs(session, now) === 0,
  };
}

export function parseActiveTimer(
  serialized: string | null,
): ActiveTimer | null {
  if (!serialized) return null;
  const focus = parseSession(serialized);
  if (focus) return focus;

  try {
    const value: unknown = JSON.parse(serialized);
    if (!value || typeof value !== "object") return null;
    const fields = value as Record<string, unknown>;
    if (fields.mode === "stopwatch") return parseStopwatch(fields);
    const {
      id,
      phase,
      minutes,
      deadline,
      activity,
      category,
      returnMode = "countdown",
    } = fields;
    if (
      phase === "break" &&
      typeof id === "string" &&
      id &&
      typeof minutes === "number" &&
      Number.isInteger(minutes) &&
      minutes >= minMinutes &&
      minutes <= maxBreakMinutes &&
      typeof deadline === "number" &&
      Number.isSafeInteger(deadline) &&
      deadline > 0 &&
      (activity === "study" || activity === "work") &&
      typeof category === "string" &&
      categoryLabel(activity, category) &&
      (returnMode === "countdown" || returnMode === "stopwatch")
    ) {
      return { id, phase, minutes, deadline, activity, category, returnMode };
    }
  } catch {
    return null;
  }
  return null;
}

export function transitionTimer(
  active: ActiveTimer | null,
  summary: FocusSummary | null,
  command: TimerCommand,
  now: number,
): {
  active: ActiveTimer | null;
  summary?: FocusSummary;
  breakResult?: BreakResult;
} {
  if (active?.phase === "break") {
    const result = finishBreak(active, now);
    return result.completed ||
      (command.type === "end-break" && command.id === active.id)
      ? { active: null, breakResult: result }
      : { active };
  }

  if (
    !active &&
    command.type === "start-break" &&
    summary?.id === command.focusId &&
    Number.isInteger(command.minutes) &&
    command.minutes >= minMinutes &&
    command.minutes <= maxBreakMinutes
  ) {
    return {
      active: {
        id: summary.id,
        phase: "break",
        minutes: command.minutes,
        deadline: now + command.minutes * minuteMs,
        activity: summary.activity,
        category: summary.category,
        returnMode: "mode" in summary ? summary.mode : "countdown",
      },
    };
  }

  const focusCommand =
    command.type === "start-break" || command.type === "end-break"
      ? ({ type: "sync" } as const)
      : command;
  if (active && "mode" in active) {
    return transitionStopwatch(
      active,
      focusCommand.type === "start" ? { type: "sync" } : focusCommand,
      now,
    );
  }
  if (focusCommand.type === "start-stopwatch") {
    return active
      ? transitionCountdown(active, { type: "sync" }, now)
      : transitionStopwatch(null, focusCommand, now);
  }
  return transitionCountdown(active, focusCommand, now);
}
