"use client";

import { useSyncExternalStore } from "react";
import {
  defaultWallpaper,
  findWallpaper,
  plainWallpaper,
  type WallpaperId,
} from "./wallpapers";

const storageKey = "quiet-interval:wallpaper:v1";
const listeners = new Set<() => void>();
let selection: WallpaperId | undefined;

function refreshSelection(value: WallpaperId) {
  if (selection === value) return;
  selection = value;
  for (const listener of listeners) listener();
}

function readSelection() {
  if (selection) return selection;
  try {
    selection = findWallpaper(window.localStorage.getItem(storageKey)).id;
  } catch {
    selection = defaultWallpaper;
  }
  return selection;
}

function onStorage(event: StorageEvent) {
  if (event.key === storageKey || event.key === null) {
    refreshSelection(findWallpaper(event.newValue).id);
  }
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function useWallpaper() {
  return useSyncExternalStore<WallpaperId>(
    subscribe,
    readSelection,
    () => defaultWallpaper,
  );
}

export function selectWallpaper(id: WallpaperId) {
  try {
    window.localStorage.setItem(storageKey, id);
  } catch {
    // The applied wallpaper is still available in the current tab.
  }
  refreshSelection(id);
}

export function fallbackWallpaper(failed: WallpaperId) {
  if (readSelection() === failed) {
    refreshSelection(
      failed === defaultWallpaper ? plainWallpaper : defaultWallpaper,
    );
  }
}
