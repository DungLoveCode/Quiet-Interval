import { describe, expect, it } from "vitest";
import {
  type CountdownCommand,
  formatCountdown,
  parseDuration,
  parseSession,
  remainingMs,
  transitionCountdown,
} from "./countdown";

const start = {
  type: "start",
  id: "test-session",
  minutes: 25,
  activity: "study",
  category: "mathematics",
} satisfies CountdownCommand;

function requireActive(result: ReturnType<typeof transitionCountdown>) {
  if (!result.active) throw new Error("Expected an active countdown");
  return result.active;
}

describe("countdown", () => {
  it("counts only running segments across repeated pauses", () => {
    const session = requireActive(transitionCountdown(null, start, 1000));
    const paused = requireActive(
      transitionCountdown(
        session,
        { type: "pause", id: session.id, revision: session.revision },
        1000 + 12 * 60_000,
      ),
    );
    expect(remainingMs(paused, 1_000_000_000)).toBe(13 * 60_000);

    const resumed = requireActive(
      transitionCountdown(
        paused,
        { type: "resume", id: paused.id, revision: paused.revision },
        1_000_000_000,
      ),
    );
    const pausedAgain = requireActive(
      transitionCountdown(
        resumed,
        { type: "pause", id: resumed.id, revision: resumed.revision },
        1_000_000_000 + 3 * 60_000,
      ),
    );
    const result = transitionCountdown(
      pausedAgain,
      { type: "finish", id: pausedAgain.id, revision: pausedAgain.revision },
      2_000_000_000,
    );
    expect(result.active).toBeNull();
    expect(result.summary).toMatchObject({
      reason: "early",
      category: "mathematics",
      focusedMs: 15 * 60_000,
    });
  });

  it("finishes running sessions early at millisecond precision", () => {
    const session = requireActive(transitionCountdown(null, start, 1000));
    const result = transitionCountdown(
      session,
      { type: "finish", id: session.id, revision: session.revision },
      2234,
    );
    expect(result.summary).toMatchObject({ reason: "early", focusedMs: 1234 });
  });

  it("resolves expiry before a late action and never counts past the deadline", () => {
    const session = requireActive(transitionCountdown(null, start, 1000));
    const finish = {
      type: "finish",
      id: session.id,
      revision: session.revision,
    } as const;
    for (const now of [1_501_000, 9_000_000]) {
      expect(transitionCountdown(session, finish, now)).toMatchObject({
        active: null,
        summary: { reason: "completed", focusedMs: 1_500_000 },
      });
    }
  });

  it("ignores a stale command and bounds the readout after a clock rollback", () => {
    const session = requireActive(transitionCountdown(null, start, 3000));
    const stalePause = { type: "pause", id: session.id, revision: 0 } as const;
    const paused = requireActive(
      transitionCountdown(session, stalePause, 4000),
    );
    const resumed = requireActive(
      transitionCountdown(
        paused,
        { type: "resume", id: paused.id, revision: paused.revision },
        5000,
      ),
    );

    expect(transitionCountdown(resumed, stalePause, 6000).active).toBe(resumed);
    expect(remainingMs(resumed, 2000)).toBe(1_499_000);
  });

  it("rounds the running display up and allows hours", () => {
    expect(formatCountdown(59_001)).toBe("01:00");
    expect(formatCountdown(1)).toBe("00:01");
    expect(formatCountdown(0)).toBe("00:00");
    expect(formatCountdown(180 * 60_000)).toBe("3:00:00");
  });

  it("accepts only whole minutes in the allowed range", () => {
    for (const value of ["", "0", "181", "1.5", "1e2", "-25", "25 min"]) {
      expect(parseDuration(value)).toBeNull();
    }
    expect(parseDuration("1")).toBe(1);
    expect(parseDuration(" 180 ")).toBe(180);
  });

  it("rejects damaged or mismatched stored sessions", () => {
    const session = requireActive(transitionCountdown(null, start, 1000));
    expect(parseSession(JSON.stringify(session))).toEqual(session);
    for (const invalid of [
      "{broken",
      "null",
      JSON.stringify({ ...session, category: "coding" }),
      JSON.stringify({ ...session, segmentMs: 2_000_000 }),
      JSON.stringify({ ...session, revision: -1 }),
    ]) {
      expect(parseSession(invalid)).toBeNull();
    }
  });
});
