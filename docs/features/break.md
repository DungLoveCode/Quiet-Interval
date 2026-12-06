# Configurable post-session break

Implemented and accepted by the owner. This slice adds one optional break after a completed or early-finished focus countdown.

## Duration

- Default to **5 minutes**. Use the existing duration editor pattern with a slider from **5–30 minutes in 5-minute steps** and an exact field for **1–30 whole minutes**.
- Show the chosen duration on the focus summary. **Edit break duration** changes the upcoming break and remembers the last applied choice in this browser, separately from the focus duration. Cancel preserves the previous choice.

## Start, skip, and finish

| Event | Behavior |
| --- | --- |
| **Focus ends** | Show the existing focus result with **Start break**, **Skip break**, and the duration control. Wait for the user's choice, including after **Finish early**. |
| **Start break** | Start the selected countdown immediately and label the screen **Break**. This version offers **End break** as the session action. Pause and resume remain a later design choice. |
| **Skip break** | Return directly to focus setup with the prior duration and activity available to edit. |
| **End break** | Stop immediately and return to focus setup. Let the user decide when to start another focus session. |
| **Break reaches zero** | Return to setup with a brief **Break complete** message. Automatically starting a new focus session is outside this slice. |

Break elapsed time stays outside focus time and history.

## Reload and recovery

- During an active break, restore the same break and its original deadline. Elapsed time continues to count while the page is closed, suspended, or in the background.
- If the break expired while the user was away, clear it and show **Break complete** on the setup screen. Subsequent reloads open setup normally.
- Reloading before **Start break** returns to setup, consistent with the temporary focus summary. An ended or skipped break stays closed after reload.
- Store one active break snapshot in the browser, with its deadline, duration, and the selection needed to return to focus setup. If storage is unavailable, continue in memory and show the existing reload-recovery notice.

## Implementation and verification

- Extend countdown storage to recognize an active break while continuing to read existing focus countdown snapshots. Reuse deadline-based timing, readout formatting, and cross-tab coordination. Serialize starts and end actions with the existing lock where supported so an active break and focus countdown cannot replace one another. Store the break-duration preference separately.
- Keep the focus summary in memory and exclude break time from any focus total. Reuse the approved workspace design and duration editor with break-specific bounds and copy.
- Test the first-visit default, bounds, preference persistence, start after normal and early finish, skip, early end, expiry while open and away, reload with time remaining, and protection against competing starts. Verify that focus totals and the existing countdown recovery still behave as approved.
