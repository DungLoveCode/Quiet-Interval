# First countdown implementation

Implemented and accepted by the owner. This slice covers the guest countdown from setup through its immediate summary and recovery of an active session.

## Duration

- Start with **25 minutes** on a first visit to match the workspace preview. Remember the last applied duration in this browser.
- Open **Edit duration** from setup. The slider moves in **5-minute increments from 5–180 minutes**. The linked field accepts any whole-minute value from **1–180 minutes**, and the thumb shows the nearest slider position. Invalid entries leave the slider at the last valid position and show an inline error on Apply. Apply uses the exact field value, and Cancel keeps the prior duration.
- Display minutes and seconds below an hour and hours, minutes, and seconds from an hour onward. Keep the readout legible at mobile widths.

## Session controls

| Action | Behavior |
| --- | --- |
| **Start focus** | Start immediately using the displayed duration and selected Study or Work category. Keep the chosen mode, duration, and activity fixed while the session is running or paused. Show the category throughout. |
| **Pause** | Freeze the remaining time and show **Paused**. The pause can last indefinitely, and paused time is excluded from focus time. |
| **Resume** | Continue from the exact remaining time. Support repeated pauses and resumes. |
| **Finish early** | Make this a distinct secondary action in both running and paused states. End the session immediately and show how much time was spent focusing and the category. |
| **Reach zero** | Finish automatically and show the same summary with a completed status. If a user action arrives after the deadline, resolve the expiry first. |
| **Start break / Skip break** | Start an optional [post-session break](break.md) or return directly to setup. The summary is temporary and guest sessions do not become history. |

## Reload behavior

- **Running with time left.** Restore the same duration and category and show the current remaining time. Time spent away counts while the timer is running, including while the tab is in the background, the browser is closed, or the device sleeps.
- **Paused.** Restore the paused state and the same remaining time, however long the user was away.
- **Past the deadline.** Show the completion summary on return and remove the active session. Count focus only through the deadline. A reload after this finalization returns to setup.
- **Browser storage unavailable.** Continue in memory and tell the user that a reload may lose the active session.

## Implementation and verification

- Keep a pure countdown engine separate from the workspace controls. Pass timestamps into transitions. Calculate running time against a deadline, persist frozen milliseconds while paused, and round only for display. Rendering callbacks refresh the readout. Reconcile immediately on reload or when the page becomes visible. [Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API).
- Store a single versioned active-session snapshot per browser origin with a stable ID, duration, category, and running or paused timing state. Write on transitions and validate before restoring. Track the last applied duration separately as a preference. Keep completion summaries in memory. [Browser storage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).
- Coordinate changes across open tabs. Use a Web Lock where available to serialize changes to the shared snapshot. Other tabs reflect the current active session. Test simultaneous starts and expiry handling. Verify the behavior on supported browsers with and without locking before promising cross-tab guarantees. [Web Locks API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API).
- Test pure transitions with simulated timestamps, including exact expiry, repeated pauses, early finish while running or paused, and bounds when the system clock changes. Verify recovery of running, paused, expired, malformed, and unavailable-storage cases. In the browser, verify duration validation, control transitions, keyboard operation, and mobile readout and overlay behavior.

Run the engine and storage tests with `bun run test`. The duration editor uses a single Radix Dialog adapted to the workspace design. In browsers without Web Locks, storage events still synchronize tabs, with best-effort handling of simultaneous writes.
