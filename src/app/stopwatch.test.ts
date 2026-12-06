import { describe, expect, it } from "vitest";
import { formatTimerSeconds } from "./countdown";
import {
  elapsedStopwatchMs,
  parseStopwatch,
  type StartStopwatch,
  transitionStopwatch,
} from "./stopwatch";

const start = {
  type: "start-stopwatch",
  id: "stopwatch",
  activity: "study",
  category: "mathematics",
} satisfies StartStopwatch;

describe("stopwatch timing", () => {
  it("accumulates only running intervals and finishes from a paused state", () => {
    const first = transitionStopwatch(null, start, 1000).active;
    const pause = { type: "pause", id: start.id, revision: 0 } as const;
    const paused = transitionStopwatch(first, pause, 3250).active;
    const resumed = transitionStopwatch(
      paused,
      { type: "resume", id: start.id, revision: 1 },
      15_000,
    ).active;
    const pausedAgain = transitionStopwatch(
      resumed,
      { ...pause, revision: 2 },
      16_325,
    ).active;

    expect(pausedAgain).toMatchObject({ phase: "paused", elapsedMs: 3575 });
    expect(
      transitionStopwatch(
        pausedAgain,
        { type: "finish", id: start.id, revision: 3 },
        100_000,
      ),
    ).toMatchObject({
      active: null,
      summary: { focusedMs: 3575, category: "mathematics", mode: "stopwatch" },
    });
  });

  it("rejects stale commands and clamps rollback before the current start", () => {
    const first = transitionStopwatch(null, start, 1000).active;
    if (!first) throw new Error("Stopwatch did not start");
    expect(elapsedStopwatchMs(first, 500)).toBe(0);
    expect(
      transitionStopwatch(
        first,
        { type: "finish", id: start.id, revision: 1 },
        2000,
      ).active,
    ).toBe(first);
    expect(parseStopwatch({ ...first, elapsedMs: -1 })).toBeNull();
    expect(parseStopwatch({ ...first, startedAt: "1000" })).toBeNull();
  });

  it("handles the hour boundary, longer hour counts, and very short finishes", () => {
    const first = transitionStopwatch(null, start, 1000).active;
    if (!first) throw new Error("Stopwatch did not start");
    const displayAt = (now: number) =>
      formatTimerSeconds(Math.floor(elapsedStopwatchMs(first, now) / 1000));
    expect(displayAt(3_600_999)).toBe("59:59");
    expect(displayAt(3_601_000)).toBe("1:00:00");
    expect(displayAt(360_001_000)).toBe("100:00:00");
    expect(
      transitionStopwatch(
        first,
        { type: "finish", id: start.id, revision: 0 },
        1100,
      ).summary?.focusedMs,
    ).toBe(100);
  });
});
