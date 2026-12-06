"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  acknowledgeFocus,
  focusQueuePrefix,
  notifyFocusStatsUpdated,
  pendingFocus,
  submitFocus,
} from "./focus-sync";
import styles from "./workspace.module.css";

const retryMs = 15_000;
const startGraceMs = 60_000;

export default function FocusSaveStatus({
  ownerId,
  completionId,
  visible,
}: {
  ownerId: string;
  completionId?: string;
  visible: boolean;
}) {
  const [status, setStatus] = useState<
    "saving" | "saved" | "retry" | "local" | null
  >(null);
  const flushRef = useRef<(() => void) | null>(null);
  const showStatus = useEffectEvent(() => flushRef.current?.());

  useEffect(() => {
    const abort = new AbortController();
    let running = false;
    let repeat = false;
    async function flush() {
      if (abort.signal.aborted) return;
      if (running) {
        repeat = true;
        return;
      }
      running = true;
      try {
        const entries = pendingFocus(ownerId);
        if (!entries.size) return;
        setStatus("saving");
        let retry = false;
        let local = false;
        for (const [key, entry] of entries) {
          if (abort.signal.aborted) return;
          try {
            const response = await submitFocus(
              "PUT",
              entry.finish,
              AbortSignal.any([abort.signal, AbortSignal.timeout(12_000)]),
            );
            if (abort.signal.aborted) return;
            if (response.ok) {
              acknowledgeFocus(key);
              notifyFocusStatsUpdated();
            } else if (
              response.status === 404 &&
              Date.now() - entry.queuedAt >= startGraceMs
            ) {
              acknowledgeFocus(key);
              local = true;
            } else if (response.status === 422) {
              acknowledgeFocus(key);
              local = true;
            } else {
              retry = true;
              if (response.status === 401 || response.status === 403) break;
            }
          } catch {
            retry = true;
          }
        }
        if (!abort.signal.aborted)
          setStatus(retry ? "retry" : local ? "local" : "saved");
      } finally {
        running = false;
        if (repeat) {
          repeat = false;
          void flush();
        }
      }
    }

    const sync = () => void flush();
    const storageChanged = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith(focusQueuePrefix)) sync();
    };
    flushRef.current = sync;
    window.addEventListener("online", sync);
    window.addEventListener("pageshow", sync);
    window.addEventListener("storage", storageChanged);
    const timer = window.setInterval(sync, retryMs);
    sync();
    return () => {
      abort.abort();
      flushRef.current = null;
      window.clearInterval(timer);
      window.removeEventListener("online", sync);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("storage", storageChanged);
    };
  }, [ownerId]);

  // A completion in this tab does not emit a browser storage event.
  // The store has staged the result before publishing the completion.
  // biome-ignore lint/correctness/useExhaustiveDependencies: Each completion should trigger one sync attempt.
  useEffect(() => showStatus(), [completionId]);

  if (!visible || !status) return null;
  return (
    <div className={styles.recoveryNotice}>
      <output>
        {status === "saving" && "Updating statistics…"}
        {status === "saved" && "Statistics updated"}
        {status === "retry" && "Focus time waiting to sync"}
        {status === "local" &&
          "Focus time couldn’t be added to your statistics"}
      </output>
      {status === "retry" && (
        <button
          type="button"
          className={styles.duration}
          onClick={() => flushRef.current?.()}
        >
          Retry save
        </button>
      )}
    </div>
  );
}
