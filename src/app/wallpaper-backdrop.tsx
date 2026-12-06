"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import styles from "./wallpaper.module.css";
import { fallbackWallpaper, useWallpaper } from "./wallpaper-preference";
import { findWallpaper, plainWallpaper, wallpaperSource } from "./wallpapers";

export default function WallpaperBackdrop() {
  const wallpaper = findWallpaper(useWallpaper());
  return (
    <div
      aria-hidden="true"
      className={styles.backdrop}
      data-wallpaper={wallpaper.id}
    >
      {wallpaper.id !== plainWallpaper && (
        <Image
          key={wallpaper.id}
          src={wallpaperSource(wallpaper.id)}
          alt=""
          fill
          unoptimized
          loading="eager"
          className={styles.wallpaperArt}
          style={
            { "--mobile-position": wallpaper.mobilePosition } as CSSProperties
          }
          onError={() => fallbackWallpaper(wallpaper.id)}
        />
      )}
    </div>
  );
}
