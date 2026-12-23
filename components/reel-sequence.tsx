"use client";

import { useEffect, useRef } from "react";
import localFont from "next/font/local";
import { ArrowDown, ArrowUp } from "lucide-react";
import { numberLabel, reels } from "@/lib/content";
import { reelTour } from "@/lib/reel-tour";

const reelTitle = localFont({
  src: "../node_modules/@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-standard-normal.woff2",
  weight: "400 900",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const selection = reelTour.map(({ slug }) => reels.find((reel) => reel.slug === slug)!);

export default function ReelSequence() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const videos = section.current!.querySelectorAll("video");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let active: HTMLVideoElement | null = null;

    function sync() {
      if (!active) return;
      if (document.hidden || reduced.matches) active.pause();
      else {
        active.muted = true;
        // Native controls remain available if autoplay is blocked.
        void active.play().catch(() => {});
      }
    }

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.intersectionRatio >= 0.62) {
          active = video;
          sync();
        } else {
          video.pause();
          if (active === video) active = null;
        }
      }
    }, { threshold: [0, 0.62] });
    videos.forEach((video) => observer.observe(video));
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      videos.forEach((video) => video.pause());
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, []);

  return (
    <section id="work" ref={section} aria-labelledby="work-title">
      <h2 id="work-title" className="sr-only">Selected reels</h2>
      {selection.map((reel, index) => {
        const next = selection[index + 1];
        return (
          <article id={reel.slug} key={reel.slug} className="reel-stop gutter" aria-labelledby={`brand-${reel.slug}`}>
            <div className="reel-copy">
              <p className="chapter-label">Reel {numberLabel(index + 1)} / {numberLabel(selection.length)}</p>
              <h3 className={reelTitle.className} id={`brand-${reel.slug}`}>{reel.brand}</h3>
              <p className="reel-result"><strong>{reel.stat}</strong> {reel.label}</p>
              <a className="chapter-link" href={next ? `#${next.slug}` : "#main"}>
                {next ? <>Next reel <ArrowDown size={16} /></> : <>Back to top <ArrowUp size={16} /></>}
              </a>
            </div>
            <video
              aria-label={`${reel.brand} — ${reel.title}`}
              src={`/reels/${reel.slug}.mp4`}
              poster={`/reels/${reel.slug}.jpg`}
              width="720"
              height="1280"
              loop
              muted
              controls
              playsInline
              preload="none"
            />
          </article>
        );
      })}
    </section>
  );
}
