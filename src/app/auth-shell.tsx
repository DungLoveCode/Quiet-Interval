import Link from "next/link";
import type { ReactNode } from "react";
import BrandHomeLink from "./brand-home-link";
import styles from "./workspace.module.css";

export default function AuthShell({
  title,
  children,
  panelClassName,
}: {
  title: string;
  children: ReactNode;
  panelClassName?: string;
}) {
  return (
    <div className={styles.workspace}>
      <header className={styles.header}>
        <BrandHomeLink />
        <Link className={styles.timerHome} href="/">
          <span aria-hidden="true">←</span>
          Back to timer
        </Link>
      </header>
      <main className={styles.main}>
        <section
          className={
            panelClassName ? `${styles.setup} ${panelClassName}` : styles.setup
          }
        >
          <h1 className={styles.stageLabel}>{title}</h1>
          {children}
        </section>
      </main>
    </div>
  );
}
