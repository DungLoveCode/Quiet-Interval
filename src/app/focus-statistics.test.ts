import { describe, expect, it } from "vitest";
import { addFocusDays, summarizeFocusDays } from "./focus-statistics";

describe("focus statistics days", () => {
  it("splits elapsed focus at local midnight and counts one completion", () => {
    const startedAt = Date.parse("2026-12-06T16:55:00Z");
    const endedAt = Date.parse("2026-12-06T17:10:00Z");
    expect([
      ...summarizeFocusDays(
        [{ startedAt, endedAt }],
        endedAt,
        "Asia/Ho_Chi_Minh",
      ),
    ]).toEqual([
      ["2026-12-06", { focusedMs: 300_000, completions: 0 }],
      ["2026-12-07", { focusedMs: 600_000, completions: 1 }],
    ]);
  });

  it("counts elapsed hours across the two daylight-saving transitions", () => {
    const shortStart = Date.parse("2026-03-08T05:00:00Z");
    const shortEnd = Date.parse("2026-03-09T04:00:00Z");
    const longStart = Date.parse("2026-11-01T04:00:00Z");
    const longEnd = Date.parse("2026-11-02T05:00:00Z");
    const zone = "America/New_York";
    expect([
      ...summarizeFocusDays(
        [{ startedAt: shortStart, endedAt: shortEnd }],
        shortEnd,
        zone,
      ),
    ]).toEqual([
      ["2026-03-08", { focusedMs: 23 * 3_600_000, completions: 0 }],
      ["2026-03-09", { focusedMs: 0, completions: 1 }],
    ]);
    expect([
      ...summarizeFocusDays(
        [{ startedAt: longStart, endedAt: longEnd }],
        longEnd,
        zone,
      ),
    ]).toEqual([
      ["2026-11-01", { focusedMs: 25 * 3_600_000, completions: 0 }],
      ["2026-11-02", { focusedMs: 0, completions: 1 }],
    ]);
  });

  it("crosses a calendar month when finding the oldest day in a range", () => {
    expect(addFocusDays("2026-12-03", -6)).toBe("2026-11-27");
  });
});
