import type { FocusInterval } from "./focus-history";

export type FocusTotals = { focusedMs: number; completions: number };
export type CategoryTotal = FocusTotals & { categoryId: string };
export type DailyTotal = CategoryTotal & { day: string };
export type FocusStatistics = {
  timeZone: string;
  automaticTimeZone: boolean;
  days: string[];
  daily: DailyTotal[];
  lifetime: CategoryTotal[];
};

export const browserTimeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone;

export function parseTimeZone(value: unknown) {
  if (
    typeof value !== "string" ||
    value.length > 100 ||
    !/^[a-zA-Z0-9_+/-]+$/.test(value)
  )
    return null;
  try {
    return new Intl.DateTimeFormat("en", { timeZone: value }).resolvedOptions()
      .timeZone;
  } catch {
    return null;
  }
}

export function focusDayFormatter(timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return (instant: number) => {
    const parts = formatter.formatToParts(instant);
    const part = (type: string) =>
      parts.find((entry) => entry.type === type)?.value;
    return `${part("year")}-${part("month")}-${part("day")}`;
  };
}

export function addFocusDays(day: string, difference: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + difference);
  return date.toISOString().slice(0, 10);
}

export function summarizeFocusDays(
  intervals: FocusInterval[],
  finishedAt: number,
  timeZone: string,
) {
  const dayOf = focusDayFormatter(timeZone);
  const totals = new Map<string, FocusTotals>();
  for (const { startedAt, endedAt } of intervals) {
    let start = startedAt;
    const lastDay = dayOf(endedAt - 1);
    while (start < endedAt) {
      const day = dayOf(start);
      let end = endedAt;
      if (day !== lastDay) {
        // Find the first instant on the next local date, even on a 23- or 25-hour day.
        let low = start + 1;
        let high = endedAt - 1;
        while (low < high) {
          const middle = low + Math.floor((high - low) / 2);
          if (dayOf(middle) === day) low = middle + 1;
          else high = middle;
        }
        end = low;
      }
      const total = totals.get(day) ?? { focusedMs: 0, completions: 0 };
      total.focusedMs += end - start;
      totals.set(day, total);
      start = end;
    }
  }

  const finishDay = dayOf(finishedAt);
  const finishTotal = totals.get(finishDay) ?? { focusedMs: 0, completions: 0 };
  finishTotal.completions = 1;
  totals.set(finishDay, finishTotal);
  return totals;
}
