import type { FocusSelection } from "./countdown";
import type { FocusMode } from "./post-session-break";

export type FocusInterval = { startedAt: number; endedAt: number };

export type FocusStart = FocusSelection & {
  ownerId: string;
  mode: FocusMode;
  plannedMinutes: number | null;
  startedAt: number;
};

export type FocusFinish = {
  ownerId: string;
  id: string;
  finishedAt: number;
  timeZone?: string;
  reason: "completed" | "early";
  intervals: FocusInterval[];
};
