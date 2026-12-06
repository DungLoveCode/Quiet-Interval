"use client";

import { useEffect, useRef, useState } from "react";
import { activities, categories } from "../activity-options";
import FocusSaveStatus from "../focus-save-status";
import {
  browserTimeZone,
  type CategoryTotal,
  type FocusStatistics,
  type FocusTotals,
} from "../focus-statistics";
import { focusStatsUpdated, notifyFocusStatsUpdated } from "../focus-sync";
import styles from "./statistics.module.css";

const ranges = [
  { id: "today", label: "Today", empty: "No focus recorded today." },
  {
    id: "week",
    label: "Last 7 days",
    empty: "No focus recorded in the last 7 days.",
  },
  { id: "all", label: "All time", empty: "No focus recorded yet." },
] as const;

type Range = (typeof ranges)[number]["id"];

const formatNumber = new Intl.NumberFormat("en");
const formatShare = new Intl.NumberFormat("en", {
  style: "percent",
  maximumFractionDigits: 1,
});
const weekday = new Intl.DateTimeFormat("en", {
  timeZone: "UTC",
  weekday: "short",
});
const fullDay = new Intl.DateTimeFormat("en", {
  timeZone: "UTC",
  dateStyle: "medium",
});

function focusDuration(milliseconds: number, detailed = false) {
  if (milliseconds === 0) return "0 min";
  if (milliseconds < 1000) return "<1 sec";
  const seconds = Math.floor(milliseconds / 1000);
  if (seconds < 60) return `${seconds} sec`;
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const parts = [];
  if (hours) parts.push(`${formatNumber.format(hours)} h`);
  if (minutes % 60) parts.push(`${minutes % 60} min`);
  if (detailed && seconds % 60) parts.push(`${seconds % 60} sec`);
  return parts.join(" ");
}

function combineTotals(entries: FocusTotals[]) {
  return entries.reduce(
    (total, entry) => ({
      focusedMs: total.focusedMs + entry.focusedMs,
      completions: total.completions + entry.completions,
    }),
    { focusedMs: 0, completions: 0 },
  );
}

function CategoryBreakdown({ entries }: { entries: CategoryTotal[] }) {
  const totals = new Map<string, number>();
  for (const entry of entries) {
    totals.set(
      entry.categoryId,
      (totals.get(entry.categoryId) ?? 0) + entry.focusedMs,
    );
  }
  const groups = activities.map(({ id, label }) => {
    const items = categories[id]
      .map((category) => ({
        ...category,
        amount: totals.get(category.id) ?? 0,
      }))
      .filter(({ amount }) => amount > 0)
      .sort((a, b) => b.amount - a.amount);

    return {
      id,
      label,
      items,
      total: items.reduce((sum, item) => sum + item.amount, 0),
    };
  });
  const total = groups.reduce((sum, group) => sum + group.total, 0);
  const categoryPeak = Math.max(
    1,
    ...groups.flatMap(({ items }) => items.map(({ amount }) => amount)),
  );
  if (total === 0) return null;

  return (
    <section className={styles.breakdown}>
      <h2>By activity</h2>
      <div className={styles.activityTrack} aria-hidden="true">
        <div className={styles.activityFill}>
          {groups.map(({ id, total: amount }) => (
            <span
              key={id}
              className={styles.activitySegment}
              data-activity={id}
              style={{ flexBasis: `${(amount / total) * 100}%` }}
            />
          ))}
        </div>
      </div>
      <dl className={styles.activityLegend}>
        {groups.map(({ id, label, total: amount }) => (
          <div key={id} data-activity={id}>
            <dt>
              <span className={styles.activityDot} aria-hidden="true" />
              {label}
            </dt>
            <dd>
              {focusDuration(amount, true)}
              <span className={styles.activityShare}>
                {formatShare.format(amount / total)}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <div className={styles.activityGroups}>
        {groups
          .filter(({ items }) => items.length > 0)
          .map(({ id, label, items }) => (
            <div key={id} className={styles.activity} data-activity={id}>
              <h3>{label} categories</h3>
              <dl>
                {items.map(({ id: categoryId, label: category, amount }) => (
                  <div key={categoryId} className={styles.categoryRow}>
                    <dt>{category}</dt>
                    <dd>
                      {focusDuration(amount, true)}
                      <span className={styles.categoryTrack} aria-hidden="true">
                        <span
                          className={styles.categoryFill}
                          style={{
                            transform: `scaleX(${amount / categoryPeak})`,
                          }}
                        />
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
      </div>
    </section>
  );
}

function WeekChart({ data }: { data: FocusStatistics }) {
  const focusByDay = data.days.map((day) =>
    data.daily
      .filter((entry) => entry.day === day)
      .reduce((sum, entry) => sum + entry.focusedMs, 0),
  );
  const max = Math.max(1, ...focusByDay);

  return (
    <section className={styles.chartSection}>
      <h2>Focus by day</h2>
      <ul className={styles.chart}>
        {data.days.map((day, index) => {
          const date = new Date(`${day}T00:00:00Z`);
          const duration = focusDuration(focusByDay[index]);
          const exactDuration = focusDuration(focusByDay[index], true);
          return (
            <li key={day} title={`${fullDay.format(date)}, ${exactDuration}`}>
              <span className="sr-only">
                {fullDay.format(date)}, {exactDuration}
              </span>
              <span className={styles.barValue} aria-hidden="true">
                {focusByDay[index] ? duration : ""}
              </span>
              <div className={styles.barTrack} aria-hidden="true">
                <div
                  className={styles.bar}
                  style={{ height: `${(focusByDay[index] / max) * 100}%` }}
                />
              </div>
              <span aria-hidden="true">{weekday.format(date)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function StatisticsDashboard({ ownerId }: { ownerId: string }) {
  const [range, setRange] = useState<Range>("week");
  const [data, setData] = useState<FocusStatistics | null>(null);
  const [error, setError] = useState("");
  const refreshRef = useRef<(() => void) | null>(null);
  const [changingZone, setChangingZone] = useState(false);
  const current = useRef<AbortController | null>(null);

  useEffect(() => {
    function refresh() {
      current.current?.abort();
      const request = new AbortController();
      current.current = request;
      const query = new URLSearchParams({
        owner: ownerId,
        timeZone: browserTimeZone(),
      });
      void fetch(`/api/focus-stats?${query}`, {
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(12_000)]),
        cache: "no-store",
      })
        .then(async (response) => {
          if (!response.ok) throw new Error();
          const result: FocusStatistics = await response.json();
          if (!request.signal.aborted) {
            setData(result);
            setError("");
          }
        })
        .catch(() => {
          if (!request.signal.aborted)
            setError("Statistics are temporarily unavailable.");
        });
    }

    function onStorage(event: StorageEvent) {
      if (event.key === focusStatsUpdated) refresh();
    }
    function onVisibility() {
      if (!document.hidden) refresh();
    }
    refreshRef.current = refresh;
    window.addEventListener(focusStatsUpdated, refresh);
    window.addEventListener("storage", onStorage);
    window.addEventListener("online", refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisibility);
    const clock = window.setInterval(() => {
      if (!document.hidden) refresh();
    }, 60_000);
    refresh();
    return () => {
      current.current?.abort();
      refreshRef.current = null;
      window.removeEventListener(focusStatsUpdated, refresh);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(clock);
    };
  }, [ownerId]);

  async function changeZone(timeZone: string) {
    setChangingZone(true);
    try {
      const query = new URLSearchParams({ owner: ownerId, timeZone });
      const result = await fetch(`/api/focus-stats?${query}`, {
        method: "PUT",
        signal: AbortSignal.timeout(12_000),
      });
      if (!result.ok) throw new Error();
      notifyFocusStatsUpdated();
    } catch {
      setError("The time zone couldn’t be updated.");
    } finally {
      setChangingZone(false);
    }
  }

  const daily = data?.daily ?? [];
  const today = data?.days.at(-1);
  const entries =
    range === "all"
      ? (data?.lifetime ?? [])
      : range === "today"
        ? daily.filter(({ day }) => day === today)
        : daily;
  const totals = combineTotals(entries);
  const zones = data
    ? [
        ...new Set([
          "UTC",
          data.timeZone,
          ...(Intl.supportedValuesOf?.("timeZone") ?? [browserTimeZone()]),
        ]),
      ].sort()
    : [];

  return (
    <>
      <FocusSaveStatus ownerId={ownerId} visible />
      {error && (
        <div className={styles.notice}>
          <output>{error}</output>
          <button type="button" onClick={() => refreshRef.current?.()}>
            Retry
          </button>
        </div>
      )}
      {!data && !error && <output>Loading statistics…</output>}
      {data && (
        <>
          <div className={styles.toolbar}>
            <fieldset className={styles.ranges}>
              <legend className="sr-only">Statistics time range</legend>
              {ranges.map(({ id, label }) => (
                <button
                  key={id}
                  aria-pressed={range === id}
                  type="button"
                  onClick={() => setRange(id)}
                >
                  {label}
                </button>
              ))}
            </fieldset>
            <div className={styles.zone}>
              <label htmlFor="statistics-zone">Time zone</label>
              <select
                id="statistics-zone"
                aria-describedby="zone-note"
                value={data.automaticTimeZone ? "auto" : data.timeZone}
                disabled={changingZone}
                onChange={(event) => void changeZone(event.currentTarget.value)}
              >
                <option value="auto">Automatic</option>
                {zones.map((zone) => (
                  <option value={zone} key={zone}>
                    {zone.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
              <span id="zone-note">
                {data.automaticTimeZone
                  ? data.timeZone.replaceAll("_", " ")
                  : "Applies to future focus time."}
              </span>
            </div>
          </div>
          <dl className={styles.totals} aria-live="polite">
            <div>
              <dt>Focus time</dt>
              <dd>{focusDuration(totals.focusedMs, true)}</dd>
            </div>
            <div>
              <dt>Finished sessions</dt>
              <dd>{formatNumber.format(totals.completions)}</dd>
            </div>
          </dl>
          {range === "week" && <WeekChart data={data} />}
          {totals.focusedMs > 0 && <CategoryBreakdown entries={entries} />}
          {totals.focusedMs === 0 && totals.completions === 0 && (
            <p className={styles.notice}>
              {ranges.find(({ id }) => id === range)?.empty}
            </p>
          )}
        </>
      )}
    </>
  );
}
