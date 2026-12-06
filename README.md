# Quiet Interval

Quiet Interval is a focus timer for studying and working. Start as a guest, choose a countdown or stopwatch, and take an optional break when you finish.

- Countdown and stopwatch with pause, resume, early finish, and recovery after reload.
- Study and Work categories, with focus totals for Today, Last 7 days, and All time on signed-in accounts.
- Wallpaper picker with Lily Pond as the default and a choice remembered by the browser.
- Email/password and optional Google sign-in. Signup requires password confirmation and signs users in immediately without email verification.

Guest timers stay on the device. Neon stores signed-in focus totals and short-lived receipts that prevent duplicate saves. The final schema keeps no individual session history.

## Run locally

Install Node.js 24 and Bun 1.4.4, then run:

```sh
bun install --frozen-lockfile
bun run dev --hostname 127.0.0.1 --port 3036
```

Open [Quiet Interval locally](http://127.0.0.1:3036). The guest workspace runs without a database. For sign-in and statistics, copy [.env.example](.env.example) to `.env.local` on a fresh checkout and fill in the settings below using a Neon development branch. Generate a new secret with `openssl rand -hex 32`.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled Neon URL for the app's limited runtime role. |
| `DATABASE_URL_DIRECT` | Direct Neon URL for Drizzle migrations. Keep it in the migration environment. |
| `BETTER_AUTH_URL` | Exact app origin, such as `http://127.0.0.1:3036` locally. Omit the trailing slash. |
| `BETTER_AUTH_SECRET` | Server secret of at least 32 characters. Use a different value in each environment. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional Google OAuth credentials. Register the exact app origin followed by `/api/auth/callback/google` in Google Cloud. |
| `SMTP_*` | Optional SMTP credentials for password reset and account deletion emails. |
| `MAILTRAP_API_TOKEN`, `MAILTRAP_FROM_EMAIL` | Optional Mailtrap Live Sending settings. When both are set, the app uses the Mailtrap API for account emails. |

For a new development database, check that the pooled and direct URLs target the same branch, then run `bun run db:check` and `bun run db:migrate`. Keep real environment files out of Git.

## Verify the build

```sh
bun run lint
bun run test
bun run build
```

To try the production build locally, stop the development server and run `bun run start --hostname 127.0.0.1 --port 3036` with local test settings. Keep the auth origin consistent with that address.

## Publish on Netlify

1. Push the app to your Git provider and import the repository into Netlify as a Next.js project. Use the repository root, `bun run build` as the build command, and `.next` as the publish directory if prompted. Use Node.js 24 and Bun 1.4.4. Netlify's Next.js adapter handles the server routes. [Next.js on Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)
2. In Netlify, set `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL` as server environment variables for production. Use the site's exact HTTPS origin, including a `.netlify.app` origin if you do not have a custom domain. For Google sign-in, add its two credentials and register the production callback in Google Cloud. Keep previews on a separate Neon branch with separate credentials if you enable auth there. [Netlify environment variables](https://docs.netlify.com/build/functions/environment-variables/)
3. Review the migration history before enabling signed-in features on production. Apply pending migrations separately with a direct URL for the production migration role. The aggregate migration copies legacy focus data, and the following migration removes the individual session tables. For an existing database, check those totals and the recovery point before applying the removal. [Backend and migration notes](docs/features/backend.md)
4. Open the deployed site and check an incognito guest session, countdown recovery, wallpaper persistence, email/password signup, Google sign-in if configured, and a completed signed-in session in Statistics. Verify auth rate limiting on the hosted origin. Confirm public-use permission for the bundled third-party artwork before publishing it.

### Email delivery

Brevo is deferred. Leave the production mail settings empty until a live provider is ready. Without a mail provider, signup and sign-in still work, and the app hides the password reset and self-service account deletion controls. To enable both later, add the provider's SMTP settings, redeploy, and test delivery and links using a disposable account.

## Project notes

[Progress](docs/PROGRESS.md) · [Roadmap](docs/ROADMAP.md) · [Backend and authentication](docs/features/backend.md)
