# First stopwatch

Implemented and accepted. The stopwatch serves open-ended focus sessions and shares the approved workspace, category controls, and post-session break.

## Workspace

- Use a labeled **Countdown / Stopwatch** radio group in the row just under the time during setup. Move **Edit duration** beside the card heading and show it in Countdown mode. Keep **Focus timer**, the paper panel, large tabular digits, and the full-width primary button. Check that the heading and duration control can reflow at larger text sizes.
- Start Stopwatch at **00:00**. Show whole elapsed seconds as `MM:SS`, then `H:MM:SS` from one hour. Allow the readout to fit longer hour counts at mobile widths.
- During a session, replace the mode selector with the state row. Show **Focusing** or **Paused** for Stopwatch. Countdowns use their progress track as before. Stopwatch uses elapsed time without a progress track because it has no target.
- Open in Countdown on the first visit and remember the last chosen mode in the browser. Switching modes during setup preserves Activity, Category, and the saved countdown duration.

## Session behavior

| Action | Result |
| --- | --- |
| **Start focus** | Start counting up immediately with the selected Activity and Category. Freeze the mode and category until the session ends. |
| **Pause / Resume** | Freeze the exact accumulated time and continue from it on resume. Pauses may last indefinitely and never count as focus. |
| **Finish session** | End from running or paused and show actual focus time and the session category in the existing summary. Use the current short-duration treatment for sessions under one second. |
| **Start break / Skip break** | Offer the same optional break, with the existing duration preference. Return to Stopwatch setup after the break or when it is skipped. |
| **Reload or reopen** | Restore running or paused state with the same category. A running stopwatch counts time away, including sleep or browser closure. A paused stopwatch stays frozen. After finishing, a reload returns to setup. |

Stopwatch sessions end manually. Guest summaries are temporary, and guest sessions do not become history. If storage is unavailable, keep the current in-memory recovery notice.

## Implementation and checks

- Add a pure stopwatch transition function using accumulated milliseconds and a start timestamp for the current running interval. Read elapsed time from timestamps and round down for display. Handle clock rollback without negative intervals. Keep the stopwatch timing logic independent of the UI.
- Extend the existing shared active-session slot and cross-tab coordination to represent Stopwatch explicitly. Keep existing countdown and break snapshots readable and allow only one active timer per browser origin. Reuse countdown and break preferences and carry the finished timer mode through break completion.
- Test repeated pauses, finish while paused or running, hour boundaries, reload and browser reopen, concurrent starts, and restoration of older countdown and break records. Verify the optional break starts once and timing stays outside focus totals.
- Verify keyboard selection and focus, stable readout and action positions, and room for long durations at 320 px and in short landscape. Announce state changes to assistive technology while keeping ordinary ticks silent.
