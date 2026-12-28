"use client";

import { useEffect, useRef } from "react";
import { axialTilt } from "./moon";
import { stats } from "@/lib/content";
import "./moon-orbit.css";

const results = [
  stats[0],
  { value: "54M+", label: "Snow White reach", brand: "Disney" },
  stats[2],
  { value: "15.7M+", label: "Views on one creator’s page", brand: "Prabhuji Nityanand" },
  stats[1],
  { value: "8M+", label: "Views on one reel", brand: "Em’s" },
  { ...stats[3], brand: "Living Liquidz" },
  { value: "2M+", label: "Views in one month", brand: "ISKCON Chowpatty" },
  { value: "1.6M", label: "Baba Quarter reel views", brand: "The Glenwalk" },
  { value: "10×", label: "Organic sales growth", brand: "Sapna Singhania" },
  { value: "550%", label: "More accounts reached", brand: "ISKCON Chowpatty" },
  { value: "585K", label: "Accounts reached organically", brand: "Mansionz" },
  { value: "1M+", label: "Skincare reel views", brand: "Dr. Bindu Sthalekar" },
  { value: "55K+", label: "Launch reel views in week one", brand: "Radio Bar" },
];

// How each part appears, in order: the star lights up, the number is uncovered
// beside it, then the lines beneath. `at` and `to` are shares of the reveal.
const PARTS: { select: string; at: number; to: number; from: Keyframe; via?: Keyframe }[] = [
  { select: ".orbit-shade", at: 0.1, to: 0.6, from: { opacity: 0 } },
  { select: ".orbit-star", at: 0, to: 0.42, from: { opacity: 0, transform: "scale(0) rotate(-90deg)" }, via: { opacity: 1, transform: "scale(1.7) rotate(0deg)" } },
  { select: "strong", at: 0.2, to: 0.7, from: { opacity: 0, clipPath: "inset(-10% 0 -10% 100%)", transform: "translateX(14px)" } },
  { select: ".orbit-label", at: 0.4, to: 0.85, from: { opacity: 0, clipPath: "inset(-10% 0 -10% 60%)", transform: "translateX(10px)" } },
  { select: "small", at: 0.55, to: 1, from: { opacity: 0, clipPath: "inset(-10% 0 -10% 60%)", transform: "translateX(10px)" } },
];
const SHOWN: Keyframe = { opacity: 1, clipPath: "inset(-10% 0 -10% 0%)", transform: "none" };
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** Length of a reveal, in ms. */
const REVEAL = 1500;

/** Only the properties a part starts with, in their finished state. */
const shown = (from: Keyframe) =>
  Object.fromEntries(Object.keys(from).map((key) => [key, SHOWN[key]])) as Keyframe;

/** The reveal as keyframes, placed between `start` and `end` of a timeline. */
function reveal({ at, to, from, via }: (typeof PARTS)[number], start: number, end: number): Keyframe[] {
  const place = (t: number) => start + (end - start) * t;
  return [
    { ...from, offset: 0 },
    { ...from, offset: place(at), easing: EASE },
    ...(via ? [{ ...via, offset: place(at + (to - at) * 0.45), easing: "ease-out" }] : []),
    { ...shown(from), offset: place(to) },
    { ...shown(from), offset: 1 },
  ];
}

export default function MoonOrbit() {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const orbit = list.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const items = Array.from(orbit.children) as HTMLLIElement[];
    let motion: Animation[] = [];
    let parts: Animation[] = [];
    let greeting: Animation[] = [];
    let greeted = false;
    const moon = orbit.closest<HTMLElement>(".moon-float")!;
    const scene = moon.parentElement!;
    const headline = scene.querySelector<HTMLElement>(".hero-line")!;

    // The orbit keeps moving under the pointer. Pausing on hover froze
    // numbers mid-fade or behind the limb, so they seemed to vanish.
    function sync() {
      for (const animation of [...motion, ...parts, ...greeting]) {
        if (animation.playState === "finished") continue;
        if (root.dataset.intro || scene.hasAttribute("data-away") || document.hidden || reduced.matches) animation.pause();
        else animation.play();
      }
    }

    function layout() {
      const width = scene.clientWidth;
      const height = scene.clientHeight;
      const radius = moon.offsetWidth / 2;
      // Layout coordinates exclude the moon's live cursor tilt and float.
      const left = moon.offsetLeft + radius;
      const top = moon.offsetTop;
      const label = items[0].offsetWidth;
      const box = headline.getBoundingClientRect();
      const frame = scene.getBoundingClientRect();
      const headlineTop = box.top - frame.top;
      const aboveHeadline = width / height < 1 && headlineTop - top >= 270;
      const first = aboveHeadline ? top + Math.min(88, height * 0.1) : Math.max(top + 54, height * 0.3);
      const last = aboveHeadline ? headlineTop - 66 : height * 0.79;
      const spacing = (last - first) / 2;
      const step = 7200;
      const elapsed = Number(motion[0]?.currentTime ?? 0);
      [...motion, ...parts].forEach((animation) => animation.cancel());
      parts = [];

      // Stagger three independent loops. Even the shorter results list in
      // the third lane keeps the same cadence when it wraps.
      const lanes = [-1, 0, 1];
      const paths = lanes.map((lane, index) => {
        const count = Math.ceil((items.length - index) / lanes.length);
        const duration = count * lanes.length * step;
        const span = 4.6 * step / duration;
        const y = first + index * spacing - top;
        const rim = radius - Math.sqrt(Math.max(0, radius ** 2 - (radius - y) ** 2));
        const clearance = Math.min(0.06 * width, 65);
        const limit = aboveHeadline ? 12 : box.right - frame.left + 20;
        const outer = rim - clearance - label / 2;
        const turn = Math.max(limit + label * 0.55 - left,
          aboveHeadline ? Math.min(outer, width * 0.45 - left) : outer);
        const entry = rim + label * 0.6;
        const exit = width - left + label * 0.75 + 24;
        const slope = aboveHeadline ? lane * 0.025 : [-0.16, -Math.tan(axialTilt), 0.06][index];
        const bow = Math.min(spacing * 0.14, 42);
        const frames: Keyframe[] = [];
        // When the whole label has come clear of the moon's edge. Nothing is
        // shown before that, so no number is ever cut in half by it.
        let clear = 0.4;
        for (let j = 0; j <= 100; j++) {
          const t = j / 100;
          const pivot = aboveHeadline ? 0.32 : 0.4;
          const back = t < pivot;
          // Ease out from behind the limb. At the turn both halves share
          // a vertical tangent, then the near side sweeps off the right edge.
          const phase = (t - pivot) / (back ? pivot : 1 - pivot);
          const angle = phase * Math.PI / 2;
          const depth = Math.sin(angle);
          // Give each value more reading time before it exits a narrow screen.
          const front = aboveHeadline && !back ? phase ** 1.6 * Math.PI / 2 : angle;
          const dx = back ? (entry - turn) * depth ** 2 : (exit - turn) * (1 - Math.cos(front));
          const x = turn + dx;
          const v = y + bow * Math.sin((t - pivot) * Math.PI) + slope * dx;
          const scale = 0.95 + 0.145 * depth;
          if (clear === 0.4 && back && x + label * 0.52 < rim) clear = t;
          frames.push({
            offset: t * span,
            transform: `translate3d(${x}px, ${v}px, 0) translate(-50%, -50%) rotate(-${axialTilt}rad) scale(${scale})`,
            opacity: 1,
            zIndex: back ? -1 : 1,
            pointerEvents: t >= 0.3 && t < 1 ? "auto" : "none",
          });
        }
        // Hold the exit transform until the cycle resets, fully outside the scene.
        frames.push({ ...frames[frames.length - 1], offset: 1, opacity: 0 });
        const start = Math.min(clear, 0.38) * span;
        return { frames, duration, start, end: start + REVEAL / duration };
      });

      motion = items.map((item, i) => {
        const { frames, duration, start, end } = paths[i % paths.length];
        const delay = (i - 3.32) * step;
        const animation = item.animate(frames, {
          duration,
          delay,
          iterations: Infinity,
        });
        animation.currentTime = reduced.matches ? 0 : elapsed;

        for (const part of PARTS) {
          const element = item.querySelector<HTMLElement>(part.select);
          if (!element) continue;
          // On the same clock as the path, so every lap reveals it again.
          const loop = element.animate(reveal(part, start, end), { duration, delay, iterations: Infinity });
          loop.currentTime = animation.currentTime;
          parts.push(loop);
          // Numbers already on their way when the page opens still get theirs.
          const travelled = Number(animation.currentTime) - delay;
          if (!greeted && !reduced.matches && travelled > end * duration)
            greeting.push(element.animate(reveal(part, 0, 1), { duration: REVEAL, delay: 250 + (i % 3) * 260, fill: "backwards" }));
        }
        return animation;
      });
      greeted = true;
      sync();
    }

    const resize = new ResizeObserver(layout);
    resize.observe(scene);
    resize.observe(moon);
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["data-intro"] });
    observer.observe(scene, { attributes: true, attributeFilter: ["data-away"] });
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", layout);
    return () => {
      [...motion, ...parts, ...greeting].forEach((animation) => animation.cancel());
      greeting = [];
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      resize.disconnect();
      reduced.removeEventListener("change", layout);
    };
  }, []);

  return (
    <div className="moon-orbit">
      <ul ref={list} aria-label="Agency and campaign results">
        {results.map((result) => (
          <li key={result.value}>
            <div>
              <i className="orbit-shade" aria-hidden="true" />
              <i className="orbit-star" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M12 0C12.7 8 16 11.3 24 12C16 12.7 12.7 16 12 24C11.3 16 8 12.7 0 12C8 11.3 11.3 8 12 0Z" /></svg>
              </i>
              <strong>{result.value}</strong>
              <span className="orbit-label">{result.label}</span>
              {"brand" in result && <small>{result.brand}</small>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
