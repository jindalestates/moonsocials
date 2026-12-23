import localFont from "next/font/local";
import { connection } from "next/server";
import { headers } from "next/headers";
import type { Metadata, Viewport } from "next";
import { site } from "@/lib/content";
import SpaceBackground from "@/components/space-background";
import SmoothScroll from "@/components/smooth-scroll";
import "./globals.css";
import "./space.css";
import "./site.css";

const sans = localFont({
  src: "../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  weight: "100 900",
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

export const viewport: Viewport = {
  themeColor: "#050608",
  colorScheme: "dark",
};

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Request-specific script nonces must also be present on secondary pages.
  await connection();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" data-scroll-behavior="smooth" className={sans.variable + " " + serif.variable} suppressHydrationWarning>
      <head>
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: `
            try {
              if (location.pathname === "/" && !location.hash &&
                  !sessionStorage.getItem("moon-intro")) {
                const root = document.documentElement;
                if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
                  // No intro: fade the homepage in instead.
                  sessionStorage.setItem("moon-intro", "seen");
                  root.dataset.introFade = "";
                } else {
                  root.dataset.intro = "pending";
                  // If the app never starts, don't leave the page covered.
                  setTimeout(() => {
                    if (root.dataset.intro === "pending") delete root.dataset.intro;
                  }, 8000);
                }
              }
            } catch {}
          ` }}
        />
      </head>
      <body>
        <SmoothScroll />
        <SpaceBackground />
        {children}
      </body>
    </html>
  );
}
