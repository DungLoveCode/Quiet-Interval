import { describe, expect, it } from "vitest";
import type { CountdownCommand } from "./countdown";
import {
  breakDurationKey,
  createCountdownStore,
  durationKey,
  focusModeKey,
  sessionKey,
} from "./countdown-store";
import type { FocusStart } from "./focus-history";
import { browserTimeZone } from "./focus-statistics";
import { focusQueuePrefix } from "./focus-sync";
import type { StartStopwatch } from "./stopwatch";

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}

const start = {
  type: "start",
  id: "first",
  minutes: 1,
  activity: "work",
  category: "coding",
} satisfies CountdownCommand;

const startStopwatch = {
  type: "start-stopwatch",
  id: "stopwatch",
  activity: "work",
  category: "coding",
} satisfies StartStopwatch;

describe("countdown recovery", () => {
  it("restores a running timer and completes it once after the deadline", async () => {
    const storage = createStorage();
    let now = 1000;
    const open = () =>
      createCountdownStore(
        () => storage,
        undefined,
        () => now,
      );
    const first = open();
    await first.dispatch({ type: "duration", minutes: 75 });
    await first.dispatch(start);

    now = 16_000;
    const reopened = open();
    await reopened.dispatch({ type: "sync" });
    expect(reopened.getSnapshot()).toMatchObject({
      active: { id: "first", deadline: 61_000, phase: "running" },
      minutes: 75,
    });

    now = 62_000;
    const expired = open();
    await expired.dispatch({ type: "sync" });
    expect(expired.getSnapshot().summary).toMatchObject({
      focusedMs: 60_000,
      reason: "completed",
    });
    expect(storage.getItem(sessionKey)).toBeNull();
    expect(storage.getItem(durationKey)).toBe("75");

    const afterCompletion = open();
    await afterCompletion.dispatch({ type: "sync" });
    expect(afterCompletion.getSnapshot().summary).toBeNull();
  });

  it("restores a paused timer with the category and exact remaining time", async () => {
    const storage = createStorage();
    let now = 1000;
    const open = () =>
      createCountdownStore(
        () => storage,
        undefined,
        () => now,
      );
    const first = open();
    await first.dispatch(start);
    now = 12_345;
    await first.dispatch({ type: "pause", id: start.id, revision: 0 });
    now = 9_000_000;
    const reopened = open();
    await reopened.dispatch({ type: "sync" });
    expect(reopened.getSnapshot().active).toMatchObject({
      activity: "work",
      category: "coding",
      phase: "paused",
      remainingMs: 48_655,
    });
  });

  it("keeps one active session through simultaneous starts and finalization", async () => {
    const storage = createStorage();
    let queue = Promise.resolve();
    let now = 1000;
    const serialize = (change: () => void) => {
      queue = queue.then(change);
      return queue;
    };
    const a = createCountdownStore(
      () => storage,
      serialize,
      () => now,
    );
    const b = createCountdownStore(
      () => storage,
      serialize,
      () => now,
    );
    await Promise.all([
      a.dispatch(start),
      b.dispatch({ ...start, id: "second" }),
    ]);
    expect(a.getSnapshot().active?.id).toBe("first");
    expect(b.getSnapshot().active?.id).toBe("first");

    now = 61_000;
    await Promise.all([
      b.dispatch({ type: "sync" }),
      a.dispatch({ type: "sync" }),
    ]);
    expect(b.getSnapshot().summary?.id).toBe("first");
    expect(a.getSnapshot().summary).toBeNull();
    expect(storage.getItem(sessionKey)).toBeNull();
  });

  it("falls back to memory if storage is blocked or becomes unwritable", async () => {
    const blocked = createCountdownStore(() => {
      throw new Error("Blocked");
    });
    await blocked.dispatch({ type: "sync" });
    await blocked.dispatch(start);
    expect(blocked.getSnapshot()).toMatchObject({
      active: { id: "first" },
      recoveryAvailable: false,
    });

    const storage = {
      ...createStorage(),
      setItem() {
        throw new Error("Quota exceeded");
      },
    };
    const readOnly = createCountdownStore(() => storage);
    await readOnly.dispatch(start);
    await readOnly.dispatch({ type: "pause", id: start.id, revision: 0 });
    expect(readOnly.getSnapshot()).toMatchObject({
      active: { phase: "paused" },
      recoveryAvailable: false,
    });
  });

  it("opens setup safely with malformed stored data", async () => {
    const storage = createStorage();
    storage.setItem(sessionKey, "{");
    storage.setItem(durationKey, "999");
    const store = createCountdownStore(() => storage);
    await store.dispatch({ type: "sync" });
    expect(store.getSnapshot()).toMatchObject({
      active: null,
      minutes: 25,
      ready: true,
    });
  });
});

describe("post-session breaks", () => {
  it("offers one break after normal completion and skips without saving one", async () => {
    const storage = createStorage();
    let now = 1000;
    const store = createCountdownStore(
      () => storage,
      undefined,
      () => now,
    );
    await store.dispatch(start);
    now = 61_000;
    await store.dispatch({ type: "sync" });
    expect(store.getSnapshot()).toMatchObject({
      active: null,
      breakMinutes: 5,
      summary: { reason: "completed", focusedMs: 60_000 },
    });
    store.dismiss();
    await store.dispatch({
      type: "start-break",
      focusId: start.id,
      minutes: 5,
    });
    expect(store.getSnapshot()).toMatchObject({ active: null, summary: null });
    expect(storage.getItem(sessionKey)).toBeNull();
  });

  it("starts after an early finish, remembers break length separately and prevents competing starts", async () => {
    const storage = createStorage();
    let now = 1000;
    const store = createCountdownStore(
      () => storage,
      undefined,
      () => now,
    );
    await store.dispatch({ type: "duration", minutes: 45 });
    await store.dispatch(start);
    now = 7_000;
    await store.dispatch({ type: "finish", id: start.id, revision: 0 });
    expect(store.getSnapshot().summary).toMatchObject({
      reason: "early",
      focusedMs: 6000,
    });
    await store.dispatch({ type: "break-duration", minutes: 3 });
    await store.dispatch({
      type: "start-break",
      focusId: start.id,
      minutes: 31,
    });
    expect(store.getSnapshot().active).toBeNull();
    await store.dispatch({
      type: "start-break",
      focusId: start.id,
      minutes: 3,
    });
    await store.dispatch({ ...start, id: "competing-focus" });
    await store.dispatch({
      type: "start-break",
      focusId: start.id,
      minutes: 10,
    });
    expect(store.getSnapshot()).toMatchObject({
      active: {
        phase: "break",
        deadline: 187_000,
        activity: "work",
        category: "coding",
      },
      summary: null,
      minutes: 45,
      breakMinutes: 3,
    });
    expect(storage.getItem(durationKey)).toBe("45");
    expect(storage.getItem(breakDurationKey)).toBe("3");
    expect(storage.getItem(sessionKey)).not.toContain("focusedMs");
  });

  it("recovers a break and returns to setup immediately on an early end", async () => {
    const storage = createStorage();
    let now = 1000;
    const open = () =>
      createCountdownStore(
        () => storage,
        undefined,
        () => now,
      );
    const first = open();
    await first.dispatch(start);
    now = 1001;
    await first.dispatch({ type: "finish", id: start.id, revision: 0 });
    await first.dispatch({
      type: "start-break",
      focusId: start.id,
      minutes: 1,
    });
    now = 15_000;
    const reopened = open();
    await reopened.dispatch({ type: "sync" });
    expect(reopened.getSnapshot().active).toMatchObject({
      phase: "break",
      deadline: 61_001,
      category: "coding",
    });
    await reopened.dispatch({ type: "end-break", id: "stale" });
    expect(reopened.getSnapshot().active?.phase).toBe("break");
    await reopened.dispatch({ type: "end-break", id: start.id });
    expect(reopened.getSnapshot()).toMatchObject({
      active: null,
      summary: null,
      breakResult: { completed: false, activity: "work", category: "coding" },
    });
    expect(storage.getItem(sessionKey)).toBeNull();
  });

  it("clears a break that expired while away and displays completion on return", async () => {
    const storage = createStorage();
    storage.setItem(
      sessionKey,
      JSON.stringify({
        phase: "break",
        id: start.id,
        minutes: 1,
        deadline: 61_000,
        activity: "work",
        category: "coding",
      }),
    );
    const open = () =>
      createCountdownStore(
        () => storage,
        undefined,
        () => 61_001,
      );
    const store = open();
    await store.dispatch({ type: "sync" });
    expect(store.getSnapshot()).toMatchObject({
      active: null,
      summary: null,
      breakResult: { completed: true, activity: "work", category: "coding" },
    });
    expect(storage.getItem(sessionKey)).toBeNull();
    const later = open();
    await later.dispatch({ type: "sync" });
    expect(later.getSnapshot().breakResult).toBeNull();
  });
});

describe("stopwatch recovery", () => {
  it("remembers the mode without replacing the saved countdown duration", async () => {
    const storage = createStorage();
    const store = createCountdownStore(() => storage);
    await store.dispatch({ type: "sync" });
    expect(store.getSnapshot().mode).toBe("countdown");
    await store.dispatch({ type: "duration", minutes: 45 });
    await store.dispatch({ type: "mode", mode: "stopwatch" });
    const reopened = createCountdownStore(() => storage);
    await reopened.dispatch({ type: "sync" });
    expect(reopened.getSnapshot()).toMatchObject({
      mode: "stopwatch",
      minutes: 45,
    });
    await reopened.dispatch({ type: "mode", mode: "countdown" });
    expect(storage.getItem(focusModeKey)).toBe("countdown");
    expect(storage.getItem(durationKey)).toBe("45");
  });

  it("recovers stopwatch intervals and returns from the optional break in stopwatch mode", async () => {
    const storage = createStorage();
    let now = 1000;
    const open = () =>
      createCountdownStore(
        () => storage,
        undefined,
        () => now,
      );
    const original = open();
    await original.dispatch(startStopwatch);
    now = 4000;
    const running = open();
    await running.dispatch({ type: "sync" });
    expect(running.getSnapshot().active).toMatchObject({
      mode: "stopwatch",
      phase: "running",
      startedAt: 1000,
    });
    await running.dispatch({
      type: "pause",
      id: startStopwatch.id,
      revision: 0,
    });
    now = 80_000;
    const paused = open();
    await paused.dispatch({ type: "sync" });
    expect(paused.getSnapshot().active).toMatchObject({
      phase: "paused",
      elapsedMs: 3000,
      category: "coding",
    });
    await paused.dispatch({
      type: "resume",
      id: startStopwatch.id,
      revision: 1,
    });
    now += 4000;
    await paused.dispatch({
      type: "finish",
      id: startStopwatch.id,
      revision: 2,
    });
    expect(paused.getSnapshot().summary).toMatchObject({ focusedMs: 7000 });
    const fresh = open();
    await fresh.dispatch({ type: "sync" });
    expect(fresh.getSnapshot().summary).toBeNull();
    const startBreak = {
      type: "start-break",
      focusId: startStopwatch.id,
      minutes: 1,
    } as const;
    await paused.dispatch(startBreak);
    now += 5000;
    await paused.dispatch(startBreak);
    await fresh.dispatch({ type: "sync" });
    expect(fresh.getSnapshot().active).toMatchObject({
      phase: "break",
      returnMode: "stopwatch",
      deadline: 144_000,
    });
    await fresh.dispatch({ type: "end-break", id: startStopwatch.id });
    expect(fresh.getSnapshot()).toMatchObject({
      mode: "stopwatch",
      active: null,
      summary: null,
      breakResult: {
        returnMode: "stopwatch",
        category: "coding",
        completed: false,
      },
    });
  });

  it("serializes competing Stopwatch and Countdown starts into one active timer", async () => {
    const storage = createStorage();
    let queue = Promise.resolve();
    const serialize = (change: () => void) => {
      queue = queue.then(change);
      return queue;
    };
    const first = createCountdownStore(() => storage, serialize);
    const second = createCountdownStore(() => storage, serialize);
    await Promise.all([first.dispatch(startStopwatch), second.dispatch(start)]);
    expect(second.getSnapshot().active?.id).toBe(startStopwatch.id);
    await first.dispatch({
      type: "finish",
      id: startStopwatch.id,
      revision: 0,
    });
    await second.dispatch(start);
    await first.dispatch(startStopwatch);
    expect(first.getSnapshot().active?.id).toBe(start.id);
  });
});

describe("completed focus history", () => {
  const owner = "account-a";
  const queueKey = (id: string) => `${focusQueuePrefix}${owner}:${id}`;

  it("does not acquire an account when a guest timer is recovered or finished after sign-in", async () => {
    const storage = createStorage();
    const starts: FocusStart[] = [];
    let now = 1000;
    const open = () =>
      createCountdownStore(
        () => storage,
        undefined,
        () => now,
        (start) => starts.push(start),
      );
    await open().dispatch(start);
    now = 4000;
    const recovered = open();
    await recovered.dispatch(
      { type: "finish", id: start.id, revision: 0 },
      owner,
    );
    expect(recovered.getSnapshot().summary?.focusedMs).toBe(3000);
    expect(starts).toEqual([]);
    expect(storage.getItem(queueKey(start.id))).toBeNull();
  });

  it("queues one countdown completion at its deadline after a reload", async () => {
    const storage = createStorage();
    let now = 1000;
    const starts: FocusStart[] = [];
    const open = () =>
      createCountdownStore(
        () => storage,
        undefined,
        () => now,
        (start) => starts.push(start),
      );
    await open().dispatch(start, owner);
    now = 42_000;
    await open().dispatch({ type: "pause", id: start.id, revision: 0 });
    now = 61_000;
    await open().dispatch({ type: "resume", id: start.id, revision: 1 });
    now = 80_001;
    await open().dispatch({ type: "sync" });
    await open().dispatch({ type: "sync" });
    expect(starts).toHaveLength(1);
    expect(starts[0]).toMatchObject({
      ownerId: owner,
      startedAt: 1000,
      plannedMinutes: 1,
    });
    expect(JSON.parse(storage.getItem(queueKey(start.id)) ?? "null")).toEqual({
      queuedAt: now,
      finish: {
        ownerId: owner,
        id: start.id,
        reason: "completed",
        finishedAt: 80_000,
        timeZone: browserTimeZone(),
        intervals: [
          { startedAt: 1000, endedAt: 42_000 },
          { startedAt: 61_000, endedAt: 80_000 },
        ],
      },
    });
  });

  it("keeps a paused stopwatch result with the account that started it", async () => {
    const storage = createStorage();
    let now = 1000;
    const open = () =>
      createCountdownStore(
        () => storage,
        undefined,
        () => now,
        () => {},
      );
    await open().dispatch(startStopwatch, owner);
    now = 4000;
    await open().dispatch({
      type: "pause",
      id: startStopwatch.id,
      revision: 0,
    });
    now = 6000;
    await open().dispatch(
      { type: "finish", id: startStopwatch.id, revision: 1 },
      "account-b",
    );
    expect(
      JSON.parse(storage.getItem(queueKey(startStopwatch.id)) ?? "null").finish,
    ).toEqual({
      ownerId: owner,
      id: startStopwatch.id,
      reason: "completed",
      finishedAt: now,
      timeZone: browserTimeZone(),
      intervals: [{ startedAt: 1000, endedAt: 4000 }],
    });
  });
});
