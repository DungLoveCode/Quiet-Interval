import { categoryLabel } from "./activity-options";
import type { FocusControl, FocusSelection } from "./countdown";

type StopwatchDetails = FocusSelection & {
  mode: "stopwatch";
  revision: number;
  elapsedMs: number;
};

export type StopwatchSession = StopwatchDetails &
  ({ phase: "running"; startedAt: number } | { phase: "paused" });

export type StopwatchSummary = FocusSelection & {
  mode: "stopwatch";
  reason: "completed";
  focusedMs: number;
};

export type StartStopwatch = { type: "start-stopwatch" } & FocusSelection;

type StopwatchCommand = StartStopwatch | FocusControl | { type: "sync" };

export function elapsedStopwatchMs(session: StopwatchSession, now: number) {
  if (session.phase === "paused") return session.elapsedMs;
  return Math.min(
    Number.MAX_SAFE_INTEGER,
    session.elapsedMs + Math.max(0, now - session.startedAt),
  );
}

export function transitionStopwatch(
  active: StopwatchSession | null,
  command: StopwatchCommand,
  now: number,
): { active: StopwatchSession | null; summary?: StopwatchSummary } {
  if (!active) {
    if (command.type !== "start-stopwatch") return { active };
    const { id, activity, category } = command;
    return {
      active: {
        id,
        activity,
        category,
        phase: "running",
        mode: "stopwatch",
        revision: 0,
        elapsedMs: 0,
        startedAt: now,
      },
    };
  }

  if (
    command.type === "start-stopwatch" ||
    command.type === "sync" ||
    command.id !== active.id ||
    command.revision !== active.revision
  ) {
    return { active };
  }

  const { id, activity, category, mode, revision } = active;
  const elapsedMs = elapsedStopwatchMs(active, now);
  const details = {
    id,
    activity,
    category,
    mode,
    revision: revision + 1,
    elapsedMs,
  };

  switch (command.type) {
    case "pause":
      return active.phase === "running"
        ? { active: { ...details, phase: "paused" } }
        : { active };
    case "resume":
      return active.phase === "paused"
        ? { active: { ...details, phase: "running", startedAt: now } }
        : { active };
    case "finish":
      return {
        active: null,
        summary: {
          id,
          activity,
          category,
          mode,
          reason: "completed",
          focusedMs: elapsedMs,
        },
      };
  }
}

export function parseStopwatch(
  value: Record<string, unknown>,
): StopwatchSession | null {
  const {
    mode,
    id,
    activity,
    category,
    revision,
    elapsedMs,
    phase,
    startedAt,
  } = value;
  if (
    mode !== "stopwatch" ||
    typeof id !== "string" ||
    !id ||
    (activity !== "study" && activity !== "work") ||
    typeof category !== "string" ||
    !categoryLabel(activity, category) ||
    !isNonnegativeInteger(revision) ||
    !isNonnegativeInteger(elapsedMs)
  ) {
    return null;
  }

  const details: StopwatchDetails = {
    id,
    activity,
    category,
    revision,
    elapsedMs,
    mode,
  };
  if (phase === "paused") return { ...details, phase };
  if (phase === "running" && isNonnegativeInteger(startedAt)) {
    return { ...details, phase, startedAt };
  }
  return null;
}

function isNonnegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
