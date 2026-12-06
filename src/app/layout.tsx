import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import WallpaperBackdrop from "./wallpaper-backdrop";

const geistSans = localFont({
  src: "./fonts/geist-latin.woff2",
  weight: "100 900",
  variable: "--font-geist-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Quiet Interval",
  description: "A quiet focus workspace for study and work.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={geistSans.variable}>
      <body>
        <WallpaperBackdrop />
        {children}
      </body>
    </html>
  );
}
