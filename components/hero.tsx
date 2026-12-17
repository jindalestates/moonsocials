"use client";

import { useEffect, useRef } from "react";
import { createMoonDust } from "./moon-dust";
import { MoonMark, SocialsMark } from "./type";
import RotatingText from "./RotatingText";

export default function Hero() {
  const tilt = useRef<HTMLDivElement>(null);
  const moonHost = useRef<HTMLButtonElement>(null);
  const bgVideo = useRef<HTMLVideoElement>(null);

  // Background loop: start it, and restart it if the browser ever stops it.
  useEffect(() => {
    const v = bgVideo.current!;
    const start = () => {
      if (v.paused && !document.hidden) v.play().catch(() => {});
    };
    start();
    v.addEventListener("pause", start);
    document.addEventListener("visibilitychange", start);
    return () => {
      v.removeEventListener("pause", start);
      document.removeEventListener("visibilitychange", start);
    };
  }, []);

  // Moon: the supplied photographic moon with its dust layer (see moon-dust.ts).
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const engine = createMoonDust(moonHost.current!, {
      photo: "/bg/moon-atlas.webp",
      reducedMotion: reduced,
    });
    if (!engine) {
      tilt.current!.dataset.fallback = "true";
      return;
    }
    const visibility = () => engine.setVisible(!document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      engine.destroy();
    };
  }, []);

  return (
    <section className="scene" aria-labelledby="hero-title">
      <video
        ref={bgVideo}
        className="scene-bg"
        src="/bg/lake.mp4"
        poster="/bg/lake-poster.jpg"
        muted
        loop
        autoPlay
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
      />
      <div className="grain" aria-hidden="true" />
      <h1 id="hero-title" className="sr-only">
        Moon Socials. Brands people stop scrolling for.
      </h1>
      <div className="moon-tilt" ref={tilt}>
        <button
          type="button"
          ref={moonHost}
          className="moon-host"
          aria-label="Scatter moon dust. Hover, click or press Enter."
        />
      </div>
      <div className="words-layer" aria-hidden="true">
        <div className="word word-moon">
          <MoonMark />
        </div>
        <div className="word word-socials">
          <SocialsMark />
        </div>
      </div>
      <div className="hud gutter">
        <p className="tagline" aria-label="Brands people stop scrolling for.">
          <span>Brands people stop</span>
          <RotatingText
            texts={["scrolling", "searching", "looking", "saving"]}
            effect="slide"
            direction="up"
            highlight
            highlightColor="#d4ff3a"
            staggerDuration={0.025}
            staggerFrom="last"
            rotationInterval={3500}
            mainClassName="tagline-word"
            aria-hidden="true"
          />
          <span>for.</span>
        </p>
        <p className="tagline-sub">
          A social media &amp; branding agency in Mumbai. Strategy, content and
          performance for 250+ brands.
        </p>
      </div>
    </section>
  );
}
