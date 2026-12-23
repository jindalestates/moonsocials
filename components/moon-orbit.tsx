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

// Each number settles out of a fine dust on its first appearance only.
const DUST: Keyframe[] = [
  { opacity: 0, filter: "blur(10px)", transform: "translate3d(0, 6px, 0) scale(1.12)" },
  { opacity: 0.7, filter: "blur(2px)", transform: "translate3d(0, 1px, 0) scale(1.02)", offset: 0.6 },
  { opacity: 1, filter: "blur(0px)", transform: "none" },
];

export default function MoonOrbit() {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const orbit = list.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const items = Array.from(orbit.children) as HTMLLIElement[];
    let motion: Animation[] = [];
    const dust: Animation[] = [];
    const dusted = new WeakSet<HTMLLIElement>();
    const moon = orbit.closest<HTMLElement>(".moon-float")!;
    const scene = moon.parentElement!;
    const headline = scene.querySelector<HTMLElement>(".hero-line")!;

    // The orbit keeps moving under the pointer. Pausing on hover froze
    // numbers mid-fade or behind the limb, so they seemed to vanish.
    function sync() {
      for (const animation of [...motion, ...dust]) {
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
      const headlineTop = headline.getBoundingClientRect().top - scene.getBoundingClientRect().top;
      const aboveHeadline = width / height < 1 && headlineTop - top >= 270;
      const first = aboveHeadline ? top + Math.min(88, height * 0.1) : Math.max(top + 54, height * 0.3);
      const last = aboveHeadline ? headlineTop - 66 : height * 0.79;
      const spacing = (last - first) / 2;
      const step = 7200;
      const elapsed = Number(motion[0]?.currentTime ?? 0);
      motion.forEach((animation) => animation.cancel());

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
        const limit = aboveHeadline ? 12 : headline.offsetLeft + headline.offsetWidth + 20;
        const outer = rim - clearance - label / 2;
        const turn = Math.max(limit + label * 0.55 - left,
          aboveHeadline ? Math.min(outer, width * 0.45 - left) : outer);
        const entry = rim + label * 0.6;
        const exit = width - left + label * 0.75 + 24;
        const slope = aboveHeadline ? lane * 0.025 : [-0.16, -Math.tan(axialTilt), 0.06][index];
        const bow = Math.min(spacing * 0.14, 42);
        const frames: Keyframe[] = [];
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
          const light = Math.min(1, Math.max(0, (t - 0.08) / 0.23));
          frames.push({
            offset: t * span,
            transform: `translate3d(${x}px, ${v}px, 0) translate(-50%, -50%) rotate(-${axialTilt}rad) scale(${scale})`,
            opacity: light * light * (3 - 2 * light),
            zIndex: back ? -1 : 1,
            pointerEvents: t >= 0.18 && t < 1 ? "auto" : "none",
          });
        }
        // Hold the exit transform until the cycle resets, fully outside the scene.
        frames.push({ ...frames[frames.length - 1], offset: 1, opacity: 0 });
        return { frames, duration };
      });

      motion = items.map((item, i) => {
        const { frames, duration } = paths[i % paths.length];
        const delay = (i - 3.32) * step;
        const animation = item.animate(frames, {
          duration,
          delay,
          iterations: Infinity,
        });
        animation.currentTime = reduced.matches ? 0 : elapsed;

        // Dust in on the first time this number becomes visible. It starts
        // exactly when the label's own fade-in begins (8% into its path), so
        // the number and its label appear together.
        if (!reduced.matches && !dusted.has(item)) {
          dusted.add(item);
          for (const part of item.querySelectorAll("strong, span, small")) {
            const fade = part.animate(DUST, {
              duration: 1600,
              delay: Math.max(0, delay + 0.08 * duration),
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              fill: "backwards",
            });
            // Share the label's clock, so the number never waits on a
            // different timeline than the label it belongs to.
            fade.currentTime = animation.currentTime;
            dust.push(fade);
          }
        }
        return animation;
      });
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
      motion.forEach((animation) => animation.cancel());
      dust.forEach((animation) => animation.cancel());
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
            <strong>{result.value}</strong>
            <span>{result.label}</span>
            {"brand" in result && <small>{result.brand}</small>}
          </li>
        ))}
      </ul>
    </div>
  );
}
