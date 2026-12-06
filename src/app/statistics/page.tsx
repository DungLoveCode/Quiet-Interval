import { redirect } from "next/navigation";
import { Suspense } from "react";
import { readAuthSession } from "@/server/auth/session";
import AuthShell from "../auth-shell";
import styles from "./statistics.module.css";
import StatisticsDashboard from "./statistics-dashboard";

export default function StatisticsPage() {
  return (
    <AuthShell title="Focus statistics" panelClassName={styles.panel}>
      <Suspense fallback={<p>Loading statistics…</p>}>
        <StatisticsContent />
      </Suspense>
    </AuthShell>
  );
}

async function StatisticsContent() {
  const session = await readAuthSession();
  if (!session) redirect("/sign-in");
  return (
    <StatisticsDashboard key={session.user.id} ownerId={session.user.id} />
  );
}
