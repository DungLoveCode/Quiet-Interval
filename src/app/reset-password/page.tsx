import Link from "next/link";
import { Suspense } from "react";
import AuthShell from "../auth-shell";
import ResetForm from "./reset-form";

type ResetProps = { searchParams: Promise<{ token?: string }> };

export default function ResetPage(props: ResetProps) {
  return (
    <AuthShell title="Set a new password">
      <Suspense fallback={<p>Checking your reset link…</p>}>
        <ResetContent {...props} />
      </Suspense>
    </AuthShell>
  );
}

async function ResetContent({ searchParams }: ResetProps) {
  const { token } = await searchParams;
  return typeof token === "string" && token ? (
    <ResetForm token={token} />
  ) : (
    <p>
      This reset link is incomplete or expired.{" "}
      <Link href="/sign-in?mode=forgot">Request a new link</Link>.
    </p>
  );
}
