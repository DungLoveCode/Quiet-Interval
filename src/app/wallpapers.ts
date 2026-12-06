export const defaultWallpaper = "lily-pond";
export const plainWallpaper = "plain";

export const wallpapers = [
  { id: defaultWallpaper, name: "Lily Pond", mobilePosition: "47%" },
  { id: "sunbringer", name: "Sunbringer", mobilePosition: "70%" },
  { id: "neon-action", name: "Neon Action", mobilePosition: "28%" },
  { id: "lantern-studio", name: "Lantern Studio", mobilePosition: "57%" },
  { id: "rooftop", name: "Rooftop at Dusk", mobilePosition: "37%" },
  { id: "summer-window", name: "Summer Window", mobilePosition: "50%" },
  { id: plainWallpaper, name: "Plain", mobilePosition: "50%" },
] as const;

export type Wallpaper = (typeof wallpapers)[number];
export type WallpaperId = Wallpaper["id"];

export function findWallpaper(id: string | null) {
  return wallpapers.find((wallpaper) => wallpaper.id === id) ?? wallpapers[0];
}

export function wallpaperSource(id: WallpaperId, preview = false) {
  return `/wallpapers/${id}${preview ? "-preview" : ""}.webp`;
}
