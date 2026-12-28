"use client";

import { useEffect, useRef } from "react";
import { Logo } from "./type";
import { createFlight, type Flight } from "./intro-flight";
import { moonControls, spinRate, type MoonControls } from "./moon";
import "./intro.css";

/** Logo reveal and shine, in seconds. */
const REVEAL = 1.5;
/** The camera move. */
const FLIGHT = 3.1;
/** Cross-fade from the intro moon to the identical homepage moon. */
const HANDOFF = 0.35;
/** How long to wait for slow assets before going straight home. */
const MAX_WAIT = 6;
/** Fallback fade when the intro can't run (for example without WebGL). */
const BAIL = 0.45;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOut = (t: number) => 1 - (1 - t) ** 2;
const sineInOut = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

/**
 * Speed profile for the flight: zero at both ends, peaking just before the
 * moon. Integrated once into a lookup table so progress is smooth.
 */
const SPEED_A = 2;
const SPEED_B = 1.5;
const speedAt = (s: number) => s ** SPEED_A * (1 - s) ** SPEED_B;
const PROGRESS = (() => {
  const steps = 512;
  const table = new Float32Array(steps + 1);
  for (let i = 1; i <= steps; i++) {
    const a = speedAt((i - 1) / steps);
    const b = speedAt(i / steps);
    table[i] = table[i - 1] + (a + b) / 2;
  }
  return table.map((v) => v / table[steps]);
})();
function progressAt(s: number) {
  const x = clamp(s) * (PROGRESS.length - 1);
  const i = Math.floor(x);
  if (i >= PROGRESS.length - 1) return 1;
  return PROGRESS[i] + (PROGRESS[i + 1] - PROGRESS[i]) * (x - i);
}

function decode(src: string) {
  const image = new Image();
  image.decoding = "async";
  image.src = src;
  return image.decode();
}

export default function Intro() {
  const overlay = useRef<HTMLDivElement>(null);
  const eligible = useRef<boolean | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const layer = overlay.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const hero = document.querySelector<HTMLElement>(".moon-host");
    const sky = document.querySelector<HTMLElement>(".space-depth");
    const header = document.querySelector<HTMLElement>(".masthead");
    eligible.current ??= root.dataset.intro === "pending";
    if (!eligible.current || motion.matches || !hero || !sky || !header) {
      delete root.dataset.intro;
      return;
    }

    const logo = layer.querySelector<HTMLElement>(".intro-logo")!;
    const shine = layer.querySelector<HTMLElement>(".intro-shine")!;
    const shineCopy = layer.querySelector<HTMLElement>(".intro-shine-copy")!;
    const black = layer.querySelector<HTMLElement>(".intro-black")!;
    const vignette = layer.querySelector<HTMLElement>(".intro-vignette")!;
    const moonCanvas = layer.querySelector<HTMLCanvasElement>(".intro-moon")!;
    const space = layer.querySelector<HTMLVideoElement>(".intro-space")!;
    const headerParts = [header, ...document.querySelectorAll<HTMLElement>(".hero-copy")];
    const controls = document.querySelectorAll<HTMLElement>(".skip, .masthead, #main, .site-footer");

    let done = false;
    let frame = 0;
    let flight: Flight | null = null;
    let assetsReady = false;
    let failed = false;
    let fontsReady = false;
    let heroMoon: MoonControls | undefined;
    let heroReady = false;
    let heroAsked = false;
    let logoWidth = 0;
    let shineWidth = 0;
    let revealStart = 0;
    let waitStart = 0;
    let readyAt = 0;
    let phase: "wait" | "reveal" | "hold" | "flight" | "handoff" | "bail" = "wait";
    let phaseStart = 0;
    let last = 0;
    let longitude = 0;

    function release() {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", finish);
      window.removeEventListener("pagehide", finish);
      window.removeEventListener("resize", onResize);
      controls.forEach((element) => { element.inert = false; });
      headerParts.forEach((part) => part.style.removeProperty("opacity"));
      headerParts.forEach((part) => part.style.removeProperty("transform"));
      hero!.style.removeProperty("opacity");
      sky!.style.removeProperty("transition");
      // Free the intro's GPU context once the browser is idle, so the clean-up
      // never lands on a visible frame.
      space.pause();
      const spent = flight;
      flight = null;
      spent?.clearSky();
      if (spent) {
        const free = () => spent.dispose();
        if ("requestIdleCallback" in window) requestIdleCallback(free, { timeout: 2000 });
        else setTimeout(free, 300);
      }
      delete root.dataset.intro;
    }

    function finish() {
      if (done) return;
      done = true;
      release();
    }

    function measure() {
      logoWidth = logo.offsetWidth;
      shineWidth = shine.offsetWidth;
    }

    function onResize() {
      measure();
      flight?.resize();
    }

    function setLogo(x: number, scale: number, opacity: number) {
      logo.style.transform = `translate3d(${x.toFixed(2)}px,0,0) scale(${scale.toFixed(4)})`;
      logo.style.opacity = opacity.toFixed(3);
    }

    function setShine(progress: number) {
      // A soft window slides across while its bright copy stays put.
      const x = -shineWidth + (logoWidth + shineWidth) * progress;
      shine.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      shineCopy.style.transform = `translate3d(${(-x).toFixed(2)}px,0,0)`;
    }

    function revealHeader(time: number) {
      headerParts.forEach((part, index) => {
        const t = easeOut(clamp((time - index * 0.11) / 0.68));
        part.style.opacity = t.toFixed(3);
        part.style.transform = `translate3d(0,${(-12 * (1 - t)).toFixed(2)}px,0)`;
      });
    }

    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      heroMoon ??= moonControls.get(hero!);
      if (heroMoon && !heroAsked) {
        heroAsked = true;
        heroMoon.ready.then((ok) => { heroReady = ok; failed ||= !ok; });
      }
      const spaceReady = space.readyState >= 3 || space.error !== null;
      const ready = assetsReady && heroReady && spaceReady && !failed;
      if (ready && !readyAt) readyAt = now;
      const t = (now - phaseStart) / 1000;

      if (phase === "wait") {
        // Nothing moves until the fonts, galaxy and moon texture are decoded,
        // both shaders are compiled and their first frames have drawn. The
        // heavy GPU work happens here, on black, never mid-animation.
        waitStart ||= now;
        if (!fontsReady || !ready || now <= readyAt) {
          if (failed || (now - waitStart) / 1000 > MAX_WAIT) {
            phase = "bail";
            phaseStart = now;
          }
          return;
        }
        measure();
        phase = "reveal";
        revealStart = now;
        return;
      }

      if (phase === "reveal" || phase === "hold") {
        const r = (now - revealStart) / 1000;
        // Keep the flight's first frame drawing, so the zoom starts on a
        // pipeline that is already running.
        flight!.render(0, heroMoon!.getLongitude(), 0);
        const arrive = easeOut(clamp(r / 1.42));
        setLogo(0, 0.945 + 0.055 * arrive, arrive);
        setShine(sineInOut(clamp((r - 0.45) / 1.0)));
        if (r < REVEAL) return;
        // Start the zoom only once everything has loaded and drawn a frame.
        if (ready && now > readyAt) {
          phase = "flight";
          phaseStart = now;
          space.currentTime = 0;
          space.play().catch(() => { /* The still frame stays on screen. */ });
          return;
        }
        if (phase === "reveal") {
          phase = "hold";
        } else if (failed) {
          phase = "bail";
          phaseStart = now;
        }
        return;
      }

      if (phase === "flight") {
        const s = clamp(t / FLIGHT);
        const u = progressAt(s);
        longitude = heroMoon!.getLongitude() + spinRate * t;
        flight!.render(u, longitude, s);
        // The clip pushes in as the camera flies: it starts with the flight and
        // fades out just before the homepage takes over.
        space.style.opacity = (smooth(0, 0.1, u) * (1 - smooth(0.82, 1, u))).toFixed(3);
        space.style.transform = `scale(${(1 + 0.7 * u).toFixed(4)})`;
        // The camera drifts right and flies past the logo.
        const drift = smooth(0, 0.22, u);
        setLogo(-0.06 * logoWidth * drift, 1 + 0.9 * smooth(0.06, 0.3, u) ** 2, 1 - smooth(0.08, 0.28, u));
        black.style.opacity = (1 - smooth(0.1, 0.4, u)).toFixed(3);
        vignette.style.opacity = (1 - smooth(0.3, 0.8, u)).toFixed(3);
        moonCanvas.style.opacity = smooth(0.12, 0.28, u).toFixed(3);
        revealHeader(t - (FLIGHT - 0.6));
        if (s >= 1) {
          phase = "handoff";
          phaseStart = now;
        }
        return;
      }

      if (phase === "handoff") {
        // Both moons share the final pose and rotation, so this is seamless.
        const c = sineInOut(clamp(t / HANDOFF));
        longitude += spinRate * dt;
        flight!.render(1, longitude, 1);
        heroMoon!.setLongitude(longitude);
        // Fade only the top canvas so the sky never shows through the disc.
        hero!.style.opacity = "1";
        moonCanvas.style.opacity = (1 - c).toFixed(3);
        revealHeader(FLIGHT + t - (FLIGHT - 0.6));
        if (t >= HANDOFF) finish();
        return;
      }

      // phase === "bail": go straight to the homepage with a short fade.
      const f = clamp(t / BAIL);
      layer.style.opacity = (1 - f).toFixed(3);
      revealHeader(f * 0.9);
      if (f >= 1) finish();
    }

    try {
      sessionStorage.setItem("moon-intro", "seen");
      root.dataset.intro = "playing";
      controls.forEach((element) => { element.inert = true; });
      headerParts.forEach((part) => { part.style.opacity = "0"; });
      // The sky follows the camera exactly while the intro runs.
      sky.style.transition = "none";
      motion.addEventListener("change", finish);
      window.addEventListener("pagehide", finish);
      window.addEventListener("resize", onResize);

      document.fonts.ready.then(() => { fontsReady = true; });
      space.preload = "auto";
      Promise.all([
        decode("/bg/sky.webp"),
        createFlight({ moonCanvas, hero, sky }),
      ]).then(([, created]) => {
        if (done) {
          created.dispose();
          return;
        }
        flight = created;
        assetsReady = true;
      }, () => { failed = true; });

      frame = requestAnimationFrame(tick);
    } catch {
      finish();
    }

    return () => {
      if (!done) release();
    };
  }, []);

  return (
    <div className="intro" ref={overlay} aria-hidden="true">
      <div className="intro-black" />
      <video
        className="intro-space"
        src="/bg/space-zoom.mp4"
        poster="/bg/space-zoom-poster.jpg"
        muted
        playsInline
        preload="none"
        disablePictureInPicture
      />
      <canvas className="intro-moon" width="0" height="0" />
      <div className="intro-vignette" />
      <div className="intro-logo">
        <div className="intro-metal"><Logo /></div>
        <div className="intro-shine">
          <div className="intro-shine-copy"><Logo /></div>
        </div>
      </div>
    </div>
  );
}
