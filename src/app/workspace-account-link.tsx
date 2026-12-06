"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { authClient } from "./auth-client";
import { countdownStore } from "./countdown-store";
import WallpaperPicker from "./wallpaper-picker";
import styles from "./workspace.module.css";

export default function WorkspaceAccountLink() {
  const { data: session } = authClient.useSession();
  const { active, ready, summary } = useSyncExternalStore(
    countdownStore.subscribe,
    countdownStore.getSnapshot,
    countdownStore.getServerSnapshot,
  );
  if (!ready || active || summary) return null;

  return (
    <nav className={styles.workspaceLinks} aria-label="Workspace">
      {session && (
        <Link className={styles.accountLink} href="/statistics">
          Statistics
        </Link>
      )}
      <WallpaperPicker />
      <Link
        className={styles.accountLink}
        href={session ? "/account" : "/sign-in"}
      >
        Account
      </Link>
    </nav>
  );
}
