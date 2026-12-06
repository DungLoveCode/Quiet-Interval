import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAuthSettings } from "@/server/auth";
import { readAuthSession } from "@/server/auth/session";
import AuthShell from "../auth-shell";
import AuthForm, { type AuthMode } from "./auth-form";

type SignInProps = { searchParams: Promise<{ mode?: string; error?: string }> };

export default function SignInPage(props: SignInProps) {
  return (
    <Suspense
      fallback={
        <AuthShell title="Sign in">
          <p>Loading…</p>
        </AuthShell>
      }
    >
      <SignInContent {...props} />
    </Suspense>
  );
}

async function SignInContent({ searchParams }: SignInProps) {
  const query = await searchParams;
  const settings = getAuthSettings();
  if (!settings) {
    return (
      <AuthShell title="Sign in">
        <p>Sign-in is temporarily unavailable.</p>
      </AuthShell>
    );
  }
  if (await readAuthSession()) redirect("/account");

  const mode: AuthMode =
    query.mode === "sign-up" ||
    (query.mode === "forgot" && settings.mailEnabled)
      ? query.mode
      : "sign-in";
  const title =
    mode === "sign-up"
      ? "Create account"
      : mode === "forgot"
        ? "Reset password"
        : "Sign in";
  return (
    <AuthShell title={title}>
      <AuthForm
        key={mode}
        mode={mode}
        mailEnabled={settings.mailEnabled}
        googleEnabled={settings.googleEnabled}
        callbackError={Boolean(query.error)}
      />
    </AuthShell>
  );
}
