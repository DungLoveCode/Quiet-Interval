import BrandHomeLink from "./brand-home-link";
import FocusSetup from "./focus-setup";
import styles from "./workspace.module.css";
import WorkspaceAccountLink from "./workspace-account-link";

export default function Home() {
  return (
    <div className={styles.workspace}>
      <header className={styles.header}>
        <BrandHomeLink />
        <WorkspaceAccountLink />
      </header>
      <main className={styles.main}>
        <FocusSetup />
      </main>
    </div>
  );
}
