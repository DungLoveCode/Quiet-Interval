import Image from "next/image";
import Link from "next/link";
import styles from "./workspace.module.css";

export default function BrandHomeLink() {
  return (
    <Link
      href="/"
      className={styles.brandHome}
      aria-label="Quiet Interval home"
    >
      <Image
        className={styles.brand}
        src="/brand/quiet-interval.svg"
        alt=""
        width={194}
        height={32}
        loading="eager"
      />
    </Link>
  );
}
