import type { FocusFinish, FocusStart } from "./focus-history";
import { browserTimeZone } from "./focus-statistics";

export const focusStatsUpdated = "quiet-interval:stats-updated";

export function notifyFocusStatsUpdated() {
  window.dispatchEvent(new Event(focusStatsUpdated));
  try {
    window.localStorage.setItem(focusStatsUpdated, String(Date.now()));
  } catch {
    // The current page still receives the update if storage is unavailable.
  }
}

export const focusQueuePrefix = "quiet-interval:focus-pending:v1:";
type QueueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type PendingFocus = { finish: FocusFinish; queuedAt: number };

const memoryQueue = new Map<string, PendingFocus>();

function ownerPrefix(ownerId: string) {
  return `${focusQueuePrefix}${encodeURIComponent(ownerId)}:`;
}

export function queueFocus(
  storage: QueueStorage | undefined,
  finish: FocusFinish,
  queuedAt: number,
) {
  const key = ownerPrefix(finish.ownerId) + finish.id;
  const entry = { finish, queuedAt };
  try {
    if (storage) {
      if (storage.getItem(key) === null)
        storage.setItem(key, JSON.stringify(entry));
      return true;
    }
  } catch {
    // Preserve the completed result in this tab if storage is full or blocked.
  }
  if (!memoryQueue.has(key)) memoryQueue.set(key, entry);
  return false;
}

export function pendingFocus(ownerId: string) {
  const prefix = ownerPrefix(ownerId);
  const pending = new Map<string, PendingFocus>();
  try {
    const storage = window.localStorage;
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (!key?.startsWith(prefix)) continue;
      const raw = storage.getItem(key);
      if (!raw) continue;
      try {
        const entry = JSON.parse(raw) as PendingFocus;
        if (
          entry.finish?.ownerId === ownerId &&
          prefix + entry.finish.id === key
        )
          pending.set(key, entry);
      } catch {
        // Ignore malformed queue entries without blocking other saves.
      }
    }
  } catch {
    // The current tab can still upload its in-memory completions.
  }
  for (const [key, entry] of memoryQueue) {
    if (key.startsWith(prefix) && !pending.has(key)) pending.set(key, entry);
  }
  return pending;
}

export function acknowledgeFocus(key: string) {
  memoryQueue.delete(key);
  try {
    window.localStorage.removeItem(key);
  } catch {
    // A later replay is safe once storage is available again.
  }
}

export function submitFocus(
  method: "POST" | "PUT",
  payload: FocusStart | FocusFinish,
  signal = AbortSignal.timeout(12_000),
) {
  return fetch("/api/focus-sessions", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(
      method === "POST" ? { ...payload, timeZone: browserTimeZone() } : payload,
    ),
    signal,
    keepalive: method === "POST",
  });
}
