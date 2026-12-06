import { categoryLabel } from "@/app/activity-options";
import { maxMinutes, minMinutes, minuteMs } from "@/app/countdown";
import type { FocusInterval } from "@/app/focus-history";
import { parseTimeZone } from "@/app/focus-statistics";
import { readAuthSession } from "@/server/auth/session";
import { addFocusCompletion, startFocusStats } from "@/server/focus-stats";

const maxBodyBytes = 256 * 1024;
const clockToleranceMs = 60_000;
const result = (status: number, code: string) =>
  Response.json({ code }, { status });

async function readBody(
  request: Request,
): Promise<Record<string, unknown> | null> {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return null;
  const reader = request.body?.pipeThrough(new TextDecoderStream()).getReader();
  if (!reader) return null;
  let body = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      body += value;
      if (body.length > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
    }
    const value: unknown = JSON.parse(body);
    return value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function isTimestamp(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= Date.now() + clockToleranceMs
  );
}

function readIntervals(value: unknown): FocusInterval[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 4096)
    return null;
  const intervals: FocusInterval[] = [];
  let previousEnd = 0;
  for (const entry of value) {
    const startedAt: unknown = entry?.startedAt;
    const endedAt: unknown = entry?.endedAt;
    if (
      !isTimestamp(startedAt) ||
      !isTimestamp(endedAt) ||
      startedAt < previousEnd ||
      endedAt <= startedAt
    )
      return null;
    intervals.push({ startedAt, endedAt });
    previousEnd = endedAt;
  }
  return intervals;
}

async function saveStart(
  userId: string,
  id: string,
  body: Record<string, unknown>,
) {
  const { activity, category, mode, plannedMinutes, startedAt } = body;
  if (
    (activity !== "study" && activity !== "work") ||
    typeof category !== "string" ||
    !isTimestamp(startedAt) ||
    startedAt < Date.now() - clockToleranceMs ||
    !(
      (mode === "stopwatch" && plannedMinutes === null) ||
      (mode === "countdown" &&
        typeof plannedMinutes === "number" &&
        Number.isInteger(plannedMinutes) &&
        plannedMinutes >= minMinutes &&
        plannedMinutes <= maxMinutes)
    )
  )
    return result(422, "invalid_start");

  if (!categoryLabel(activity, category))
    return result(422, "invalid_category");
  await startFocusStats(
    userId,
    id,
    {
      categoryId: category,
      mode,
      plannedMinutes,
      startedAt,
    },
    parseTimeZone(body.timeZone) ?? "UTC",
  );
  return result(200, "started");
}

async function saveFinish(
  userId: string,
  id: string,
  body: Record<string, unknown>,
) {
  const { finishedAt, reason } = body;
  const intervals = readIntervals(body.intervals);
  if (
    !isTimestamp(finishedAt) ||
    (reason !== "completed" && reason !== "early") ||
    !intervals ||
    intervals[intervals.length - 1].endedAt > finishedAt
  )
    return result(422, "invalid_finish");

  const status = await addFocusCompletion(
    userId,
    id,
    {
      finishedAt,
      reason,
      intervals,
      timeZone: parseTimeZone(body.timeZone),
    },
    minuteMs,
  );

  if (status === 404) return result(status, "start_missing");
  if (status === 422) return result(status, "invalid_finish");
  return result(200, "saved");
}

async function handle(request: Request, save: typeof saveStart) {
  if (request.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return result(403, "origin");
  try {
    const session = await readAuthSession();
    if (!session) return result(401, "sign_in_required");
    const body = await readBody(request);
    if (
      !body ||
      typeof body.id !== "string" ||
      !/^[a-zA-Z0-9-]{1,64}$/.test(body.id)
    )
      return result(422, "invalid_request");
    if (body.ownerId !== session.user.id) return result(403, "account_changed");
    return await save(session.user.id, body.id, body);
  } catch {
    console.error("Quiet Interval focus session write failed.");
    return result(503, "try_again");
  }
}

export function POST(request: Request) {
  return handle(request, saveStart);
}

export function PUT(request: Request) {
  return handle(request, saveFinish);
}
