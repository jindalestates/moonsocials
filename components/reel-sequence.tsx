"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import localFont from "next/font/local";
import { ArrowDown, ArrowUp, ArrowUpRight } from "lucide-react";
import { numberLabel } from "@/lib/content";
import ProjectGallery from "./project-gallery";
import type { ReelClient } from "@/lib/reel-clients";
import Device from "./reel-device";
import { smoothScroll } from "./smooth-scroll";
import "./reel-spread.css";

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

export default function ReelSequence({ clients }: { clients: ReelClient[] }) {
  const section = useRef<HTMLElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);
  const manualPause = useRef<HTMLVideoElement | null>(null);
  const reel = clients[active];
  const next = clients[active + 1];
  const previousClient = clients[active - 1];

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
    let lastPage = -1;
    function update() {
      // The shorter reduced-motion page can clamp scrollY and send a scroll
      // event before the media-query change. Never use the old stops for it.
      if (!step || measuredReduced !== reduced.matches) return;
      const position = (window.scrollY - start) / step;
      const current = Math.round(position);
      const page = Math.max(0, Math.min(stops.length - 1, current));
      // The camera moves the feed during animated swipes. With motion
      // disabled the camera is idle, so switch directly between whole reels.
      if (reduced.matches) {
        track.style.transform = `translate3d(0, ${-100 * page}%, 0)`;
      }
      const visible = current >= 0 && current < stops.length;
      const next = visible ? page : null;
      // Keep the final client visible as the whole section scrolls away.
      if (previous === next && page === lastPage) return;
      previous = next;
      lastPage = page;
      setActive(page);
      setInView(visible);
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
    if (!inView) return;
    const video = feed.current!.querySelectorAll("video")[active];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    function sync() {
      if (document.hidden || reduced.matches || document.querySelector("dialog[open]") || manualPause.current === video) {
        video.pause();
      } else {
        video.muted = true;
        void video.play().catch(() => {});
      }
    }

    sync();
    const dialogs = new MutationObserver(sync);
    dialogs.observe(document.body, { subtree: true, attributeFilter: ["open"] });
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      video.pause();
      dialogs.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, [active, inView]);

  function togglePlayback() {
    const video = feed.current?.querySelectorAll("video")[active];
    if (!video) return;
    if (video.paused) {
      manualPause.current = null;
      void video.play().catch(() => {});
    } else {
      manualPause.current = video;
      video.pause();
    }
  }

  return (
    <section id="work" ref={section} aria-labelledby="work-title">
      <h2 id="work-title" className="sr-only">Selected work</h2>
      <div className="reel-stage">
        <div className="reel-copy">
          <div className="reel-story" aria-live="polite" aria-atomic="true" key={reel.id}>
            <p className={`chapter-label ${reelCounter.variable}`}>Reel {numberLabel(active + 1)} / {numberLabel(clients.length)}</p>
            <h3 className={reelTitle.className}>{reel.brand}</h3>
            <p className="reel-summary">{reel.caption}</p>
            <p className="reel-result">
              <strong>{reel.stat}</strong> {reel.label}
            </p>
          </div>
          <Link className="reel-case" href={`/work/${reel.id}`}>
            View project <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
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
              {clients.map((item, i) => (
                <video
                  key={item.slug}
                  inert={i !== active}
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
        <aside className="reel-gallery" key={reel.id} aria-label={`More work for ${reel.brand}`}>
          <p className="reel-gallery-label">More from <em>{reel.brand}</em></p>
          <ProjectGallery name={reel.brand} pieces={reel.pieces} compact />
        </aside>
        <nav className="reel-links" aria-label="Browse reels">
          {previousClient && (
            <a className="reel-previous" href={`#${previousClient.slug}`} aria-label="Previous reel">
              <ArrowUp size={18} aria-hidden="true" />
            </a>
          )}
          <a className="reel-next" href={next ? `#${next.slug}` : "#b2b"} aria-label={next ? "Next reel" : "LinkedIn & B2B"}>
            <span>{next ? "Next reel" : "LinkedIn & B2B"}</span> <ArrowDown size={18} aria-hidden="true" />
          </a>
        </nav>
      </div>
      {clients.map((item) => (
        <div key={item.slug} id={item.slug} className="reel-stop">
          <noscript><a href={`/work/${item.id}`}>{item.brand} — {item.title}</a></noscript>
        </div>
      ))}
    </section>
  );
}
