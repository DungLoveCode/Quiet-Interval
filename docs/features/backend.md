# Backend and authentication plan

The database foundation and app-hosted Better Auth are in place. The conversion from individual session records was verified on Neon development. On Neon production, migrations `0002` through `0005` are applied, and the owner confirmed the live Statistics dashboard works on Vercel.

## Recommendation

Use **Neon PostgreSQL, Drizzle ORM and Drizzle Kit, and Better Auth hosted inside the existing Next.js app**. Use the Better Auth PostgreSQL adapter for Drizzle. Serve authentication and session persistence through Next.js App Router on the Node.js runtime. Keep the local timer engine responsible for timing and recovery. [Better Auth for Next.js](https://better-auth.com/docs/integrations/next) · [Drizzle adapter](https://better-auth.com/docs/adapters/drizzle) · [Next.js on Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)

| Choice | Fit for Quiet Interval |
| --- | --- |
| Better Auth hosted in the app | Recommended. It documents Next.js 16, PostgreSQL with Drizzle, email/password, Google, password reset, and account deletion. It gives the app direct control of account linking, verification, deletion, and schema migrations. The app owns security updates, email delivery, abuse controls, and testing. |
| Neon Managed Better Auth | Viable if reducing auth maintenance takes priority. Neon runs the service, owns the auth schema and upgrades, and isolates auth by branch. It offers built-in email and a subset of Better Auth options and hooks. Validate the exact linking and deletion behaviors before switching to the managed service. |

[Better Auth account lifecycle](https://better-auth.com/docs/concepts/users-accounts) · [Neon’s managed and self-hosted comparison](https://neon.com/docs/auth/about)

## Connection and migrations

- Start with Drizzle's `node-postgres` adapter and a small reusable pool against Neon's pooled TLS endpoint. Use transactions for multi-row writes and for the auth operations supported by the selected Better Auth release. Use a separate, direct Neon connection and migration role for reviewed migrations. Keep the app role limited to its runtime queries, with no schema changes. [Drizzle PostgreSQL connection](https://orm.drizzle.team/docs/get-started-postgresql) · [Neon connection pooling](https://neon.com/docs/connect/connection-pooling)
- Pin a compatible stable release set after verifying the project's Next.js and Netlify Node runtime. Generate the Better Auth schema from the chosen configuration, check it in, then generate, review, and apply versioned SQL with Drizzle Kit. Verify on a clean development branch and on an upgrade. Apply production migrations separately from app startup, with the owner's approval. Use separate non-production secrets and synthetic data for previews. [Better Auth schema generation](https://better-auth.com/docs/adapters/drizzle#schema-generation--migration) · [Drizzle migrations](https://orm.drizzle.team/docs/migrations)
- Proposed configuration names are `DATABASE_URL` (runtime), `DATABASE_URL_DIRECT` (migration environment), `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and the chosen email provider's API key and verified sender. Keep secrets on the server and out of the repository. Use fixed local and approved production callback origins. The owner manages Netlify configuration and deployment. [Better Auth installation](https://better-auth.com/docs/installation) · [Google callback setup](https://better-auth.com/docs/authentication/google)

## Account policy

- Email/password signup signs users in immediately without email verification or SMTP. Signup requires **Password** and **Confirm password** to match. The form displays a mismatch next to the confirmation field, and the server rejects missing or mismatched confirmation.
- Password fields on sign-in, signup, and password reset start masked and have keyboard-accessible **Show/Hide** buttons. The signup password and confirmation fields toggle independently.
- Support sign-out, profile changes, and password reset that revokes existing sessions. Use secure session cookies on HTTPS and validate the session at each protected server operation. Restrict redirect targets and trusted origins. Configure and test rate limits for sign-in, sign-up, and email requests across production instances. [Next.js session protection](https://better-auth.com/docs/integrations/next#auth-protection) · [Email and password controls](https://better-auth.com/docs/authentication/email-password)
- Request only Google identity scopes (`openid`, `email`, `profile`). Disable implicit linking by matching email. Link Google from a signed-in account after fresh authentication and explicit confirmation, with verified matching email. Require verification or fresh authentication before deletion. Verify that deletion removes application records and revokes auth sessions, and define how backup retention is disclosed. [Google sign-in](https://better-auth.com/docs/authentication/google) · [Linking and deletion](https://better-auth.com/docs/concepts/users-accounts)
- Choose a transactional email provider and verified sender for password reset and account deletion confirmation. Verify both email flows in an isolated test environment. Evaluate Better Auth transaction and session-revocation settings with the pinned Drizzle adapter. [Email delivery hooks](https://better-auth.com/docs/infrastructure/services/email) · [Password reset transactions](https://better-auth.com/docs/authentication/email-password#revoking-sessions-on-password-reset)

## Focus statistics

- The timer runs and recovers locally. An authenticated start creates a receipt scoped to the account and timer ID. Guest starts stay local. The start receipt expires after seven days.
- The finish request validates active intervals and adds elapsed focus time and one completion in a transaction. Focus time follows local calendar days, and the completion counts on the finish date. Pauses and breaks contribute zero focus time.
- The same transaction clears the receipt’s start details and gives the acknowledgement a seven-day expiry. Retries return the existing result during that window. An expired receipt cannot add to the totals. New starts prune expired receipts and old daily rows in small batches.
- Daily category totals retain about 30 days, including a small UTC cut-off buffer. Lifetime totals use one row per account and category. Account deletion cascades through totals, preferences, and receipts.
- The Statistics page reads both ranges from the signed-in account. A save triggers a refresh on the current page and in other tabs. The time zone follows the browser automatically, with a manual override. Changes apply to future saves. Existing development totals were converted using UTC because the earlier records had no account time zone.

## Approval sequence

1. **Foundation.** After approval, prepare server-only Drizzle setup and reviewed migrations for an isolated Neon dev branch. Verify a clean production build, least-privileged runtime access, and repeatable migrations. Agree on project, region, and environment ownership before creating resources.
2. **Authentication.** Verify email signup without verification, immediate sign-in, server-side password confirmation, and the Show/Hide controls. Exercise Google sign-in, password reset and revocation, logout, and account deletion. Confirm email sender and callback origins before provider setup.
3. **Authenticated statistics.** Verify aggregate writes, guest and account isolation, retry receipts, calendar boundaries, and account deletion on Neon development. The guest stopwatch, countdown, and break are usable offline.

## Foundation handoff

- The first migration creates the `quiet_interval` application schema. Authentication and focus-history tables belong to their approved implementation slices.
- Use [the environment template](../../.env.example) for local configuration. Put the pooled URL for the runtime role and the direct URL for the migration role in `.env`, which Git ignores. Confirm both URLs target the same intended development branch. Give the runtime role schema usage and grant only the permissions required by each feature. Keep schema creation and migration history under the migration role.
- `bun run db:generate` generates migration files locally. Review the SQL and run `bun run db:check` before applying it. Run `bun run db:migrate` only with the intended branch's direct URL. Production migration remains a separate approved operation.
- The initial migration was applied and rerun on the Neon development branch. Both connections verified the application schema and a single journal entry over TLS. Development currently uses the owner role for both URLs. A separate limited runtime role is still required before production use.

## Development authentication

- Choose **Account** from timer setup to sign in. Authentication lives in the app, and the guest timer keeps its local state. Account controls are off the timer surface during focus and breaks.
- Set `BETTER_AUTH_URL` to the exact app origin. Local development uses `http://127.0.0.1:3036`. In Google Cloud, register `http://127.0.0.1:3036/api/auth/callback/google` for that origin. Put `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the ignored local environment file to enable the Google button. [Google callback setup](https://better-auth.com/docs/authentication/google)
- For live password reset and deletion confirmation, set `MAILTRAP_API_TOKEN` with transactional send permission and `MAILTRAP_FROM_EMAIL` to an address on a verified Mailtrap sending domain. Set both as server environment variables on the deployed app, and set `BETTER_AUTH_URL` to the public app origin so links in the emails work. Leave the Mailtrap sender unset in environments that use the `SMTP_*` settings for sandbox testing. See the [environment template](../../.env.example) and [Mailtrap sending setup](https://docs.mailtrap.io/getting-started). Restart the app after changing environment variables.
- Better Auth uses transaction-backed PostgreSQL storage and database rate limiting. The development rate limits share counters when there is no trusted client IP. Verify the proxy configuration and rate limiting on the intended host before public deployment. Account linking is disabled in this slice. [Better Auth rate limiting](https://better-auth.com/docs/concepts/rate-limit)
- Initial testing covered isolated sessions, password reset with revocation, and confirmed deletion using a local test mailbox. The owner subsequently verified Google sign-in and the original Mailtrap registration flow against Neon development and production.
- The approved signup flow was verified on Neon development. Matching passwords created an authenticated session without an email step, and the API rejected missing or mismatched confirmation. Browser checks covered the Show/Hide controls on all three forms, including keyboard operation and the 320 px signup layout.
