# Project progress

## V1 complete

The owner verified the live Vercel app and local setup and signed off on Quiet Interval v1. Local development uses a single `.env` pointed at Neon production.

## V1 milestones

Foundation inspection and initial documentation completed on 2026-12-06. The owner approved the name **Quiet Interval** and the refined **Open Interval** logo. See the [brand reference](BRAND.md) for the approved mark and outlined wordmark. Audience emphasis and detailed positioning are open.

The owner approved the [redesigned workspace](DESIGN.md) on 2026-12-06. It uses the supplied summer-window artwork, a warm paper timer panel, spruce-green controls, and the Open Interval lockup. The selective shadcn/ui with Radix decision still applies.

The owner accepted the [first countdown](features/countdown.md) and the [post-session break](features/break.md). The redesign passed all 16 app tests, source lint, TypeScript, and the production build. Browser verification covered desktop and mobile, keyboard use, duration editing, and paused countdown and active break recovery.

The owner accepted the [stopwatch](features/stopwatch.md) and the final session-action polish. All 22 app tests, source lint, TypeScript, and the production build passed. Browser verification covered keyboard mode selection, 320 px and landscape layouts, recovery, two-tab synchronization, and starting or skipping the optional break.

The owner approved the [backend plan](features/backend.md). The foundation includes the server-only Drizzle client, separate connection configuration, and a reviewed schema migration. The first and repeat migration runs passed locally and on the Neon development branch. Both development endpoints confirmed the schema and one migration journal entry.

The owner approved app-hosted Better Auth. Google sign-in passed in the local app against Neon development and production.

The owner approved the [updated password flow](features/backend.md#account-policy). Email signup signs users in immediately without email verification and requires matching Password and Confirm password fields. Neon development checks covered successful signup and rejection of missing or mismatched confirmation. Browser checks covered Show/Hide on sign-in, both signup fields, and password reset, including keyboard operation and the 320 px signup layout. All 28 app tests passed.

The owner approved the [statistics dashboard](features/backend.md#focus-statistics), including **Today**, **Last 7 days**, **All time**, automatic browser time zone with a manual override, and animated activity and category charts. Completed signed-in focus updates aggregate totals on Neon development. Guest focus stays local, and short-lived receipts prevent duplicate saves. The previous development session was converted to totals before its individual details were removed. Browser checks covered all three ranges and the effect of a time zone change on Today. All 28 app tests and TypeScript checks passed.

The owner approved the wallpaper picker, Lily Pond as the default, and the home navigation from the logo and account pages. The picker remembers the wallpaper on reload.

The [release README](../README.md#publish-on-netlify) covers the original Netlify handoff. The owner deployed Quiet Interval on Vercel. Lint, all 28 app tests, the Drizzle migration check, and the production build passed. A browser check of the local production build covered guest countdown recovery, skipping the optional break, and wallpaper persistence. A signed-in browser check on Vercel confirmed that Today, Last 7 days, and All time load after the Neon production migrations. The owner confirmed Statistics works on the live site. Live email through Brevo is deferred.

## Starter baseline

- Create Next App starter in `src/app`. Installed Next.js 16.5.0, React and React DOM 19.3.1, TypeScript 5.9.3, Tailwind CSS and its Turbopack loader 4.3.3, and Biome 2.4.2.
- Strict TypeScript with the `@/*` alias, Tailwind through Turbopack, and Biome with Next.js and React rules. Bun 1.4.4 matches `packageManager`, with a tracked `bun.lock`. Node.js 26.13.1 was used by the installed toolchain.
- Git had a clean `main` at starter commit `633e6de` before the documentation edits. Author settings are present. No Git remote is configured. The Next.js-managed blocks are preserved in `AGENTS.md`.
- `bun run lint` and `bun run --no-install tsc --noEmit` passed. The dev server served `/` with HTTP 200 and the default landing page rendered in the in-app browser.
- The starter build initially failed at font fetching and CSS worker startup. The production build later passed with the local fonts and the statistics dashboard.

## Tool inventory

| Tool | Availability and practical next step |
| --- | --- |
| Build Web Apps and Browser | Build Web Apps is available. The in-app browser passed the starter smoke check. Use these capabilities for approved frontend and browser work. |
| Playwright | Chromium binaries are cached. There is no Playwright package or E2E workflow in the project. Use the in-app browser for exploratory checks and add Playwright when an approved feature calls for repeatable E2E tests. |
| Taste Skill, Hallmark, and Unslop | Codex reports `design-taste-frontend`, `hallmark`, and `audit` as enabled repository skills. Links in this checkout's `.agents/skills` point to the installed copies in the local `Personal-Projects/.agents/skills` directory. [Codex skill locations](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills). |
| Logo Design | The manifest is installed in the shared parent directory. It can be read there when relevant. [Logo Design](https://github.com/kaankiziltug/logo-design-skill). |
| Neon | The Neon plugin is listed as available to install. The plugin, project Neon SDK, and `neonctl` are absent from the active setup. Revisit this during the approved backend stage. |
| Component library | The owner selected shadcn/ui with Radix after the [component evaluation](DESIGN.md#component-evaluation). The duration editor uses the Radix dialog primitive. |

See [approved product requirements](PRODUCT.md) and the [provisional roadmap](ROADMAP.md).
