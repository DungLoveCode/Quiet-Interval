import "server-only";

import nodemailer from "nodemailer";

export const authMailSubjects = {
  reset: "Reset your Quiet Interval password",
  deletion: "Confirm deletion of your Quiet Interval account",
} as const;

type AuthMail = { to: string; subject: string; text: string };

function createSmtpSender() {
  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.SMTP_FROM?.trim();
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;
  const port = Number(process.env.SMTP_PORT || "587");
  const local =
    process.env.NODE_ENV !== "production" &&
    (host === "127.0.0.1" || host === "localhost");

  if (
    !host ||
    !from ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    (!local && (!user || !pass)) ||
    Boolean(user) !== Boolean(pass)
  ) {
    return null;
  }

  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465 && !local,
    auth: user && pass ? { user, pass } : undefined,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 12_000,
  });

  return (mail: AuthMail) => transport.sendMail({ from, ...mail });
}

export function createAuthMailer() {
  const from = process.env.MAILTRAP_FROM_EMAIL?.trim();
  const token = process.env.MAILTRAP_API_TOKEN?.trim();
  if (from && !token) return null;

  const send =
    from && token
      ? async ({ to, subject, text }: AuthMail) => {
          const response = await fetch(
            "https://send.api.mailtrap.io/api/send",
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                from: { email: from, name: "Quiet Interval" },
                to: [{ email: to }],
                subject,
                text,
              }),
              redirect: "error",
              signal: AbortSignal.timeout(12_000),
            },
          );
          const result = response.ok ? await response.json() : null;
          if (result?.success !== true) {
            throw new Error(`Mailtrap send failed (HTTP ${response.status}).`);
          }
        }
      : createSmtpSender();
  if (!send) return null;

  return async (
    kind: keyof typeof authMailSubjects,
    to: string,
    url: string,
  ) => {
    try {
      const deletionNotice =
        kind === "deletion"
          ? "Opening this link while signed in permanently deletes your account and saved focus statistics.\n\n"
          : "";
      await send({
        to,
        subject: authMailSubjects[kind],
        text: `${authMailSubjects[kind]}\n\n${deletionNotice}${url}\n\nIf you did not request this, you can ignore this email.`,
      });
    } catch {
      console.error(`Quiet Interval auth email delivery failed (${kind}).`);
      throw new Error("Account email could not be delivered.");
    }
  };
}
