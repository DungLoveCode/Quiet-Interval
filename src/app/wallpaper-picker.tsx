"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Image from "next/image";
import { type CSSProperties, useId, useState } from "react";
import styles from "./wallpaper.module.css";
import { selectWallpaper, useWallpaper } from "./wallpaper-preference";
import {
  findWallpaper,
  plainWallpaper,
  type Wallpaper,
  type WallpaperId,
  wallpaperSource,
  wallpapers,
} from "./wallpapers";
import workspaceStyles from "./workspace.module.css";

function Preview({ wallpaper }: { wallpaper: Wallpaper }) {
  return (
    <span
      className={styles.preview}
      data-wallpaper={wallpaper.id}
      aria-hidden="true"
      style={{ "--mobile-position": wallpaper.mobilePosition } as CSSProperties}
    >
      {wallpaper.id !== plainWallpaper && (
        <Image
          src={wallpaperSource(wallpaper.id, true)}
          alt=""
          fill
          unoptimized
        />
      )}
    </span>
  );
}

export default function WallpaperPicker() {
  const selected = useWallpaper();
  const [draft, setDraft] = useState<WallpaperId>(selected);
  const radioName = useId();

  return (
    <Dialog.Root
      onOpenChange={(open) => {
        if (open) setDraft(selected);
      }}
    >
      <Dialog.Trigger
        className={`${workspaceStyles.accountLink} ${styles.trigger}`}
      >
        Wallpaper
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={workspaceStyles.dialogOverlay} />
        <Dialog.Content
          className={`${workspaceStyles.dialogContent} ${styles.dialog}`}
        >
          <Dialog.Title className={workspaceStyles.dialogTitle}>
            Wallpaper
          </Dialog.Title>
          <Dialog.Description className={workspaceStyles.dialogDescription}>
            Choose a background for this browser.
          </Dialog.Description>
          <div className={styles.largePreview}>
            <Preview wallpaper={findWallpaper(draft)} />
          </div>
          <fieldset className={styles.options}>
            <legend className="sr-only">Choose a wallpaper</legend>
            {wallpapers.map((wallpaper) => (
              <label className={styles.option} key={wallpaper.id}>
                <input
                  className="sr-only"
                  type="radio"
                  name={radioName}
                  checked={draft === wallpaper.id}
                  onChange={() => setDraft(wallpaper.id)}
                />
                <span className={styles.tile}>
                  <Preview wallpaper={wallpaper} />
                  <span className={styles.name}>{wallpaper.name}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <div className={styles.actions}>
            <Dialog.Close className={workspaceStyles.secondaryAction}>
              Cancel
            </Dialog.Close>
            <Dialog.Close
              className={workspaceStyles.primaryAction}
              onClick={() => selectWallpaper(draft)}
            >
              Apply
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
