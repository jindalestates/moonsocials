import localFont from "next/font/local";
import { connection } from "next/server";
import type { Metadata } from "next";
import { site } from "@/lib/content";
import "./globals.css";
import "./cover.css";
import "./editorial.css";

const sans = localFont({
  src: "../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  weight: "100 1000",
  variable: "--sans",
  display: "swap",
});
const serif = localFont({
  src: "../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2",
  style: "italic",
  variable: "--serif",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: "%s — Moon Socials" },
  description: site.description,
};

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Request-specific script nonces must also be present on secondary pages.
  await connection();
  return (
    <html lang="en" className={sans.variable + " " + serif.variable}>
      <body>{children}</body>
    </html>
  );
}
