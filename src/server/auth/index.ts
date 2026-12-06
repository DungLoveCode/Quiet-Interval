import "server-only";

import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { betterAuth } from "better-auth/minimal";
import { getDatabase } from "../db";
import * as schema from "../db/auth-schema";
import { createAuthMailer } from "./mail";

function initializeAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;
  if (!secret || secret.length < 32 || !baseURL) return null;

  const url = new URL(baseURL);
  const loopback = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (
    url.origin !== baseURL ||
    (url.protocol !== "https:" && !(loopback && url.protocol === "http:"))
  ) {
    throw new Error(
      "BETTER_AUTH_URL must be a full HTTPS origin or a local HTTP origin.",
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const googleEnabled = Boolean(clientId && clientSecret);
  const sendMail = createAuthMailer();

  const auth = betterAuth({
    appName: "Quiet Interval",
    secret,
    baseURL,
    trustedOrigins: [baseURL],
    database: drizzleAdapter(getDatabase(), {
      provider: "pg",
      schema,
      transaction: true,
    }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: 12,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: sendMail
        ? ({ user, url }) => sendMail("reset", user.email, url)
        : undefined,
    },
    hooks: {
      before: createAuthMiddleware(async ({ path, body }) => {
        if (path !== "/sign-up/email") return;
        if (
          typeof body?.confirmPassword !== "string" ||
          body.confirmPassword !== body.password
        ) {
          throw new APIError("BAD_REQUEST", {
            code: "PASSWORD_MISMATCH",
            message: "Passwords do not match.",
          });
        }
      }),
    },
    socialProviders:
      clientId && clientSecret
        ? {
            google: {
              clientId,
              clientSecret,
              disableDefaultScope: true,
              scope: ["openid", "email", "profile"],
              accessType: "online",
              requireEmailVerification: true,
            },
          }
        : undefined,
    account: {
      accountLinking: { enabled: false, disableImplicitLinking: true },
      encryptOAuthTokens: true,
    },
    user: {
      deleteUser: {
        enabled: Boolean(sendMail),
        sendDeleteAccountVerification: sendMail
          ? ({ user, url }) => sendMail("deletion", user.email, url)
          : undefined,
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 60, max: 5 },
      },
    },
    advanced: {
      useSecureCookies: url.protocol === "https:",
      ipAddress: { ipAddressHeaders: [] },
    },
    logger: { disabled: true },
  });

  return { auth, googleEnabled, mailEnabled: Boolean(sendMail) };
}

let settings: ReturnType<typeof initializeAuth> | undefined;

export function getAuthSettings() {
  if (settings === undefined) settings = initializeAuth();
  return settings;
}
