# Product requirements

A calm, guest-first workspace for study and work. Users can start focusing immediately, choose how they time a session, and organize focus time by activity. Signed-in users can track actual focus time over time.

## Focus and categories

- Offer a customizable focus countdown and a stopwatch. Select Study or Work and a category before starting. Keep that category attached through the session. Discuss any active-session category switch before implementing it.
- Initial Study categories are Mathematics, Science, English, IELTS, Literature, and Other. Initial Work categories are Coding, Planning, and Other. Use stable IDs. Discuss additions, custom categories, icons, colors, reordering, hiding, archiving, and uncategorized sessions separately.
- Allow indefinite manual rest with repeated pause and resume. Preserve remaining time, accumulated focus, and category. Allow finishing early while running or paused. Finalize actual focus time and show a completion summary on early completion, countdown expiry, or stopwatch finish.
- Offer one customizable post-session break with a preferred duration and an option to adjust the upcoming break. Users can start, skip, or end it early and select a category before the next focus session. Discuss break pause/resume and automatic transitions separately. The model is Focus → Break → Focus without mandatory cycles or short/long break tiers.
- Use a timestamp-based, independently testable engine with explicit transitions and stable session IDs. Recover active state after refresh and account for throttling, suspension, sleep, clock changes, and multiple tabs. Agree on browser-close and sleep behavior, notification and audio limits, duration controls and limits, and any discard flow before implementation.

## Guests and accounts

- Give guests the full timer and category selection experience. Recover active timers and persist approved preferences in the browser. Guests can see an immediate completion summary. Completed guest sessions must never become history, reach Neon, create anonymous accounts, or migrate to an account.
- Offer unobtrusive sign-in and registration. Keep authentication prompts out of active sessions. In guest analytics, explain the account benefits and invite authentication without fabricated data or urgency.
- Support email/password and Google sign-in, persistent sessions, logout, profile management, password reset, and account and personal-data deletion.
- Email signup signs users in immediately without email verification and requires matching Password and Confirm password fields. Each password field starts masked and has its own Show/Hide button. See the [approved account policy](features/backend.md#account-policy).

## Authenticated history and analytics

- Record eligible normal and early-finished focus sessions and stopwatch sessions that begin signed in. Resolve expired sessions and account changes securely. Keep pending data account-specific, use idempotent writes, and distinguish saved, pending, and failed sync states.
- Record the stable session and owner IDs, activity and category, timer mode, planned duration if applicable, actual focused and paused durations, timestamps, completion status, and active intervals for midnight allocation. Use integer durations. Exclude rest, breaks, discarded sessions, duplicates, and guests. Preserve history across category renames or archiving.
- Last 7 days covers today and the previous six local calendar days in the user's configured time zone. Show total, Study and Work time, daily time and average, session count, category totals and distribution, and most focused category. Lifetime covers all eligible records and shows overall, group, and dynamic category totals, distribution, top category, and count.
- Filter by period, Study or Work, and category. Derive both periods from the same eligible records with consistent totals and correct allocation across midnight. Provide loading, empty, and error states. Retain older records for lifetime analytics and support deletion.

## Product and design decisions

- The identity should work for studying and working, feel calm, distinctive, modern, refined, and professional, and support extended daily use. Name, audience emphasis, brand personality, visual direction, and component library require approval.
- Prioritize immediate timer access, readability, semantic controls, keyboard navigation, visible focus, contrast, accessible mobile interactions, and reduced motion.
- Use the approved [summer window direction](DESIGN.md) for the initial workspace. Wallpaper switching is deferred to a future stage.
- Tasks, sounds, focus environments, planners, goals, custom themes and backgrounds, shortcuts, and gamification are proposals for separate approval.
