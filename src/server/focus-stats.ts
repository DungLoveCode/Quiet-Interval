import "server-only";

import { and, eq, gte, lte, sql } from "drizzle-orm";
import type { FocusInterval } from "@/app/focus-history";
import {
  addFocusDays,
  type FocusStatistics,
  focusDayFormatter,
  summarizeFocusDays,
} from "@/app/focus-statistics";
import { getDatabase } from "./db";
import {
  focusDaily,
  focusLifetime,
  focusStatsReceipt,
  focusStatsSettings,
} from "./db/focus-stats-schema";

const receiptLifetimeMs = 7 * 86_400_000;
const retainedDays = 30;

type PendingStart = NonNullable<typeof focusStatsReceipt.$inferSelect.pending>;

async function pruneExpiredFocusStats() {
  // Each start removes a bounded batch, including records for inactive accounts.
  await getDatabase().execute(sql`
    with expired_receipts as (
      select user_id, timer_id from quiet_interval.focus_stats_receipt
      where expires_at <= now() order by expires_at limit 128 for update skip locked
    ), deleted_receipts as (
      delete from quiet_interval.focus_stats_receipt r using expired_receipts e
      where (r.user_id, r.timer_id) = (e.user_id, e.timer_id)
    ), expired_days as (
      select user_id, day, category_id from quiet_interval.focus_daily
      where day < (now() at time zone 'UTC')::date - 31
      order by day limit 128 for update skip locked
    )
    delete from quiet_interval.focus_daily d using expired_days e
    where (d.user_id, d.day, d.category_id) = (e.user_id, e.day, e.category_id)
  `);
}

export async function startFocusStats(
  userId: string,
  timerId: string,
  pending: PendingStart,
  timeZone: string,
) {
  const expiresAt = new Date(Date.now() + receiptLifetimeMs);
  await getDatabase().transaction(async (tx) => {
    await tx
      .insert(focusStatsSettings)
      .values({ userId, timeZone })
      .onConflictDoNothing();
    await tx
      .insert(focusStatsReceipt)
      .values({
        userId,
        timerId,
        pending,
        expiresAt,
      })
      .onConflictDoNothing();
  });
  try {
    await pruneExpiredFocusStats();
  } catch {
    console.error("Quiet Interval could not prune expired focus statistics.");
  }
}

type FocusCompletion = {
  finishedAt: number;
  reason: "completed" | "early";
  intervals: FocusInterval[];
  timeZone: string | null;
};

export async function addFocusCompletion(
  userId: string,
  timerId: string,
  completion: FocusCompletion,
  plannedMinuteMs: number,
) {
  const { finishedAt, reason, intervals } = completion;
  const focusedMs = intervals.reduce(
    (total, { startedAt, endedAt }) => total + endedAt - startedAt,
    0,
  );

  return await getDatabase().transaction(async (tx) => {
    const identity = and(
      eq(focusStatsReceipt.userId, userId),
      eq(focusStatsReceipt.timerId, timerId),
    );
    const [receipt] = await tx
      .select()
      .from(focusStatsReceipt)
      .where(identity)
      .for("update");
    const now = Date.now();
    if (!receipt || receipt.expiresAt.getTime() <= now) return 404;
    if (!receipt.pending) return 200;

    const { categoryId, startedAt, mode, plannedMinutes } = receipt.pending;
    const plannedMs = (plannedMinutes ?? 0) * plannedMinuteMs;
    if (
      intervals[0].startedAt < startedAt ||
      (mode === "stopwatch"
        ? reason !== "completed"
        : reason === "completed"
          ? focusedMs !== plannedMs
          : focusedMs >= plannedMs)
    )
      return 422;

    const [settings] = await tx
      .select()
      .from(focusStatsSettings)
      .where(eq(focusStatsSettings.userId, userId))
      .for("share");
    const timeZone =
      settings?.automaticTimeZone === false
        ? settings.timeZone
        : (completion.timeZone ?? settings?.timeZone ?? "UTC");
    const oldest = addFocusDays(
      focusDayFormatter(timeZone)(now),
      1 - retainedDays,
    );
    const totals = summarizeFocusDays(intervals, finishedAt, timeZone);
    const daily = [...totals]
      .filter(([day]) => day >= oldest)
      .map(([day, total]) => ({ userId, categoryId, day, ...total }));

    await tx
      .insert(focusLifetime)
      .values({ userId, categoryId, focusedMs, completions: 1 })
      .onConflictDoUpdate({
        target: [focusLifetime.userId, focusLifetime.categoryId],
        set: {
          focusedMs: sql`${focusLifetime.focusedMs} + excluded.focused_ms`,
          completions: sql`${focusLifetime.completions} + excluded.completions`,
        },
      });
    if (daily.length) {
      await tx
        .insert(focusDaily)
        .values(daily)
        .onConflictDoUpdate({
          target: [focusDaily.userId, focusDaily.day, focusDaily.categoryId],
          set: {
            focusedMs: sql`${focusDaily.focusedMs} + excluded.focused_ms`,
            completions: sql`${focusDaily.completions} + excluded.completions`,
          },
        });
    }
    await tx
      .update(focusStatsReceipt)
      .set({
        pending: null,
        expiresAt: new Date(now + receiptLifetimeMs),
      })
      .where(identity);
    return 200;
  });
}

export async function readFocusStats(
  userId: string,
  fallbackZone: string,
): Promise<FocusStatistics> {
  return getDatabase().transaction(
    async (tx) => {
      const [settings] = await tx
        .select()
        .from(focusStatsSettings)
        .where(eq(focusStatsSettings.userId, userId));
      const automaticTimeZone = settings?.automaticTimeZone ?? true;
      const timeZone =
        !automaticTimeZone && settings ? settings.timeZone : fallbackZone;
      const today = focusDayFormatter(timeZone)(Date.now());
      const days = Array.from({ length: 7 }, (_, index) =>
        addFocusDays(today, index - 6),
      );
      const daily = await tx
        .select({
          day: focusDaily.day,
          categoryId: focusDaily.categoryId,
          focusedMs: focusDaily.focusedMs,
          completions: focusDaily.completions,
        })
        .from(focusDaily)
        .where(
          and(
            eq(focusDaily.userId, userId),
            gte(focusDaily.day, days[0]),
            lte(focusDaily.day, today),
          ),
        );
      const lifetime = await tx
        .select({
          categoryId: focusLifetime.categoryId,
          focusedMs: focusLifetime.focusedMs,
          completions: focusLifetime.completions,
        })
        .from(focusLifetime)
        .where(eq(focusLifetime.userId, userId));
      return { timeZone, automaticTimeZone, days, daily, lifetime };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

export async function setFocusTimeZone(
  userId: string,
  timeZone: string | null,
) {
  const automaticTimeZone = timeZone === null;
  await getDatabase()
    .insert(focusStatsSettings)
    .values({ userId, timeZone: timeZone ?? "UTC", automaticTimeZone })
    .onConflictDoUpdate({
      target: focusStatsSettings.userId,
      set: { automaticTimeZone, ...(timeZone && { timeZone }) },
    });
}
