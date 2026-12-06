import type { FocusInterval, FocusStart } from "./focus-history";
import type { ActiveTimer, FocusSummary } from "./post-session-break";

export type FocusRecording = {
  ownerId: string;
  intervals: FocusInterval[];
};

export function restoreRecording(
  serialized: string | null,
): FocusRecording | null {
  if (!serialized) return null;
  try {
    const recording = JSON.parse(serialized).recording;
    if (
      typeof recording?.ownerId === "string" &&
      Array.isArray(recording.intervals)
    )
      return recording;
  } catch {
    return null;
  }
  return null;
}

export function makeFocusStart(
  active: Exclude<ActiveTimer, { phase: "break" }>,
  ownerId: string,
  startedAt: number,
): FocusStart {
  return {
    id: active.id,
    activity: active.activity,
    category: active.category,
    mode: "mode" in active ? active.mode : "countdown",
    plannedMinutes: "minutes" in active ? active.minutes : null,
    ownerId,
    startedAt,
  };
}

export function finishTime(
  active: ActiveTimer,
  summary: FocusSummary,
  now: number,
) {
  return active.phase === "running" &&
    "deadline" in active &&
    summary.reason === "completed"
    ? active.deadline
    : now;
}

export function closeFocusInterval(
  recording: FocusRecording,
  active: ActiveTimer,
  end: number,
) {
  if (active.phase !== "running") return recording;
  const start =
    "startedAt" in active
      ? active.startedAt
      : active.deadline - active.segmentMs;
  const lastEnd = recording.intervals.at(-1)?.endedAt ?? 0;
  const startedAt = Math.max(start, lastEnd);
  if (end <= startedAt) return recording;
  return {
    ...recording,
    intervals: [...recording.intervals, { startedAt, endedAt: end }],
  };
}
