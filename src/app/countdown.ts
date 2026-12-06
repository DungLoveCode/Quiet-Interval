import { type Activity, categoryLabel } from "./activity-options";

export const defaultMinutes = 25;
export const minMinutes = 1;
export const maxMinutes = 180;
export const minuteMs = 60_000;

export type FocusSelection = {
  id: string;
  activity: Activity;
  category: string;
};

type SessionDetails = FocusSelection & { minutes: number };

type SessionIdentity = Pick<SessionDetails, "id"> & { revision: number };

export type FocusControl = {
  type: "pause" | "resume" | "finish";
} & SessionIdentity;

export type CountdownSession = SessionDetails &
  SessionIdentity &
  (
    | { phase: "running"; deadline: number; segmentMs: number }
    | { phase: "paused"; remainingMs: number }
  );

export type CountdownSummary = SessionDetails & {
  reason: "completed" | "early";
  focusedMs: number;
};

export type CountdownCommand =
  | { type: "sync" }
  | ({ type: "start" } & SessionDetails)
  | FocusControl;

export function parseDuration(
  value: string,
  maximum = maxMinutes,
): number | null {
  const minutes = Number(value);
  return /^\d+$/.test(value.trim()) &&
    minutes >= minMinutes &&
    minutes <= maximum
    ? minutes
    : null;
}

export function remainingMs(
  session:
    | CountdownSession
    | { phase: "break"; deadline: number; minutes: number },
  now: number,
) {
  if (session.phase === "paused") return session.remainingMs;
  const segmentMs =
    session.phase === "break" ? session.minutes * minuteMs : session.segmentMs;
  return Math.min(segmentMs, Math.max(0, session.deadline - now));
}

export function formatCountdown(milliseconds: number) {
  return formatTimerSeconds(Math.ceil(milliseconds / 1000));
}

export function formatTimerSeconds(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  const clock = `${pad(minutes)}:${pad(seconds % 60)}`;
  return hours ? `${hours}:${clock}` : clock;
}

function complete(
  { id, minutes, activity, category }: SessionDetails,
  remaining: number,
): CountdownSummary {
  return {
    id,
    minutes,
    activity,
    category,
    reason: remaining === 0 ? "completed" : "early",
    focusedMs: minutes * minuteMs - remaining,
  };
}

type Transition = {
  active: CountdownSession | null;
  summary?: CountdownSummary;
};

export function transitionCountdown(
  active: CountdownSession | null,
  command: CountdownCommand,
  now: number,
): Transition {
  if (!active) {
    if (command.type !== "start") return { active };

    const { id, minutes, activity, category } = command;
    const segmentMs = minutes * minuteMs;
    return {
      active: {
        id,
        minutes,
        activity,
        category,
        revision: 0,
        phase: "running",
        segmentMs,
        deadline: now + segmentMs,
      },
    };
  }

  const remaining = remainingMs(active, now);
  if (remaining === 0) return { active: null, summary: complete(active, 0) };
  if (
    command.type === "sync" ||
    command.type === "start" ||
    command.id !== active.id ||
    command.revision !== active.revision
  ) {
    return { active };
  }

  const { id, minutes, activity, category, revision } = active;
  const details = { id, minutes, activity, category, revision: revision + 1 };

  switch (command.type) {
    case "pause":
      return active.phase === "running"
        ? { active: { ...details, phase: "paused", remainingMs: remaining } }
        : { active };
    case "resume":
      return active.phase === "paused"
        ? {
            active: {
              ...details,
              phase: "running",
              deadline: now + remaining,
              segmentMs: remaining,
            },
          }
        : { active };
    case "finish":
      return { active: null, summary: complete(active, remaining) };
  }
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

export function parseSession(
  serialized: string | null,
): CountdownSession | null {
  if (!serialized) return null;

  try {
    const value: unknown = JSON.parse(serialized);
    if (!value || typeof value !== "object") return null;

    const { id, minutes, activity, category, revision, phase } =
      value as Record<string, unknown>;
    if (
      typeof id !== "string" ||
      !id ||
      !isPositiveInteger(minutes) ||
      minutes < minMinutes ||
      minutes > maxMinutes ||
      (activity !== "study" && activity !== "work") ||
      typeof category !== "string" ||
      !categoryLabel(activity, category) ||
      typeof revision !== "number" ||
      !Number.isSafeInteger(revision) ||
      revision < 0
    ) {
      return null;
    }

    const details: SessionDetails & SessionIdentity = {
      id,
      minutes,
      activity,
      category,
      revision,
    };
    const maxMs = minutes * minuteMs;
    const timing = value as Record<string, unknown>;
    if (
      phase === "running" &&
      isPositiveInteger(timing.deadline) &&
      isPositiveInteger(timing.segmentMs) &&
      timing.segmentMs <= maxMs
    ) {
      return {
        ...details,
        phase,
        deadline: timing.deadline,
        segmentMs: timing.segmentMs,
      };
    }
    if (
      phase === "paused" &&
      isPositiveInteger(timing.remainingMs) &&
      timing.remainingMs <= maxMs
    ) {
      return { ...details, phase, remainingMs: timing.remainingMs };
    }
  } catch {
    return null;
  }
  return null;
}
