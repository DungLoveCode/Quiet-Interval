import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAuthSettings } from "@/server/auth";
import { readAuthSession } from "@/server/auth/session";
import AuthShell from "../auth-shell";
import styles from "../sign-in/auth.module.css";
import AccountActions from "./account-actions";

export default function AccountPage() {
  return (
    <AuthShell title="Account">
      <Suspense fallback={<p>Loading…</p>}>
        <AccountContent />
      </Suspense>
    </AuthShell>
  );
}

async function AccountContent() {
  const session = await readAuthSession();
  if (!session) redirect("/sign-in");

  return (
    <>
      <dl className={styles.profile}>
        <div>
          <dt>Name</dt>
          <dd>{session.user.name}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{session.user.email}</dd>
        </div>
      </dl>
      <AccountActions canDelete={Boolean(getAuthSettings()?.mailEnabled)} />
    </>
  );
}
