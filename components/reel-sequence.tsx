"use client";

import { useEffect, useRef, useState } from "react";
import localFont from "next/font/local";
import { ArrowDown, ArrowUp } from "lucide-react";
import { numberLabel, reels } from "@/lib/content";
import { reelTour } from "@/lib/reel-tour";
import Device from "./reel-device";
import { smoothScroll } from "./smooth-scroll";

const reelCounter = localFont({
  src: "../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  weight: "100 1000",
  variable: "--reel-counter",
  display: "swap",
});

const reelTitle = localFont({
  src: "../node_modules/@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-standard-normal.woff2",
  weight: "400 900",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const selection = reelTour.map(({ slug }) => reels.find((reel) => reel.slug === slug)!);

export default function ReelSequence() {
  const section = useRef<HTMLElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const index = active ?? 0;
  const reel = selection[index];
  const next = selection[index + 1];

  useEffect(() => {
    const work = section.current!;
    const track = feed.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const stops = Array.from(work.querySelectorAll<HTMLElement>(".reel-stop"));
    // Match the midpoint of each camera move even when the mobile toolbar
    // changes the viewport height. Only update React when a stop changes.
    let start = 0;
    let step = 0;
    let measuredReduced = reduced.matches;
    let previous: number | null = null;
    function update() {
      // The shorter reduced-motion page can clamp scrollY and send a scroll
      // event before the media-query change. Never use the old stops for it.
      if (!step || measuredReduced !== reduced.matches) return;
      const position = (window.scrollY - start) / step;
      const current = Math.round(position);
      // The camera moves the feed during animated swipes. With motion
      // disabled the camera is idle, so switch directly between whole reels.
      if (reduced.matches) {
        const page = Math.max(0, Math.min(stops.length - 1, current));
        track.style.transform = `translate3d(0, ${-100 * page}%, 0)`;
      }
      const next = current >= 0 && current < stops.length ? current : null;
      if (previous === next) return;
      previous = next;
      setActive(next);
    }
    function measure() {
      const oldStart = start, oldStep = step;
      measuredReduced = reduced.matches;
      start = work.getBoundingClientRect().top + window.scrollY;
      step = stops[0].getBoundingClientRect().height;
      // Rotating a phone can move the last stop above the old scroll offset.
      // Keep the current video and its camera shot through that reflow. The
      // browser toolbar alone does not change the small-viewport stops.
      if (previous !== null && (step !== oldStep || Math.abs(start - oldStart) > 2)) {
        window.scrollTo({ top: start + previous * step, behavior: "instant" });
        smoothScroll.lenis?.reset();
      }
      update();
    }
    const resize = new ResizeObserver(measure);
    resize.observe(document.body);
    resize.observe(work);
    measure();
    reduced.addEventListener("change", measure);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      reduced.removeEventListener("change", measure);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", update);
      resize.disconnect();
    };
  }, []);

  useEffect(() => {
    if (active === null) return;
    const video = section.current!.querySelectorAll("video")[active];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    function sync() {
      if (document.hidden || reduced.matches) video.pause();
      else {
        video.muted = true;
        void video.play().catch(() => {});
      }
    }

    sync();
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      video.pause();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, [active]);

  function togglePlayback() {
    const video = feed.current?.querySelector<HTMLVideoElement>("video:not([inert])");
    if (!video) return;
    if (video.paused) void video.play().catch(() => {});
    else video.pause();
  }

  return (
    <section id="work" ref={section} aria-labelledby="work-title">
      <h2 id="work-title" className="sr-only">Selected reels</h2>
      <div className="reel-stage">
        <div className="reel-copy">
          <div aria-live="polite" aria-atomic="true">
            <p className={`chapter-label ${reelCounter.variable}`}>Reel {numberLabel(index + 1)} / {numberLabel(selection.length)}</p>
            <h3 className={reelTitle.className}>{reel.brand}</h3>
            <p className="reel-result"><strong>{reel.stat}</strong> {reel.label}</p>
          </div>
          <a className="chapter-link" href={next ? `#${next.slug}` : "#main"}>
            {next ? <>Next reel <ArrowDown size={16} /></> : <>Back to top <ArrowUp size={16} /></>}
          </a>
        </div>
        <div className="reel-phone">
          <Device
            image="https://static.reactbits.dev/demo-media/architecture-drum.webp"
            finish="titanium"
            width={268}
            rotateX={3}
            drag={false}
            interactive={false}
            intro={false}
            paused
          >
            <div className="reel-feed" ref={feed}>
              {selection.map((item, i) => (
                <video
                  key={item.slug}
                  inert={i !== index}
                  aria-label={`${item.brand} — ${item.title}`}
                  src={`/reels/${item.slug}.mp4`}
                  poster={`/reels/${item.slug}.jpg`}
                  width="720"
                  height="1280"
                  loop
                  muted
                  playsInline
                  preload="none"
                />
              ))}
            </div>
            <button
              type="button"
              className="reel-playback"
              aria-label={`Play or pause ${reel.brand} reel`}
              onClick={togglePlayback}
            />
          </Device>
        </div>
      </div>
      {selection.map((item) => (
        <div key={item.slug} id={item.slug} className="reel-stop">
          <noscript><a href={`/reels/${item.slug}.mp4`}>{item.brand} — {item.title}</a></noscript>
        </div>
      ))}
    </section>
  );
}
