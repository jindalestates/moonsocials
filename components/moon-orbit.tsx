"use client";

import { useEffect, useRef } from "react";
import { axialTilt, moonControls } from "./moon";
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

/** Seconds between one number and the next, and for one to cross. */
const STEP = 7.2;
const SPAN = 4.6 * STEP;
const LANES = 3;
/** On arrival the numbers sweep out from behind the moon, then slow down. */
const SWEEP = 21;
const SWEEP_TIME = 3.8;

const smooth = (value: number) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

type Lane = { cycle: number; y: number; entry: number; turn: number; exit: number; slope: number; bow: number };

/**
 * Campaign results in orbit. Each number starts wholly hidden behind the
 * moon, slides out past its edge, swings round and crosses in front. The
 * moon really covers it, so nothing has to fade or pop into view.
 *
 * The orbit is tied to the moon's own turn: spin the moon and the numbers go
 * with it, forwards or back behind the edge.
 */
export default function MoonOrbit() {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const orbit = list.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const items = Array.from(orbit.children) as HTMLLIElement[];
    const shown: (boolean | null)[] = items.map(() => null);
    /** The moon has drawn: until then there is nothing to come out from behind. */
    let ready = false;
    const moon = orbit.closest<HTMLElement>(".moon-float")!;
    const host = moon.querySelector<HTMLElement>(".moon-host")!;
    const scene = moon.parentElement!;
    const headline = scene.querySelector<HTMLElement>(".hero-line")!;
    let lanes: Lane[] = [];
    let pivot = 0.4;
    /** Easing of the near half; narrow screens give more time to read. */
    let near = 1;
    /** Seconds of orbit in one radian of the moon's turn. */
    let follow = 0;
    let elapsed = 0;
    let frame = 0;
    let last = 0;

    function layout() {
      const width = scene.clientWidth;
      const height = scene.clientHeight;
      const radius = moon.offsetWidth / 2;
      const left = moon.offsetLeft + radius;
      const top = moon.offsetTop;
      const label = items[0].offsetWidth;
      const box = headline.getBoundingClientRect();
      const frame = scene.getBoundingClientRect();
      const headlineTop = box.top - frame.top;
      const above = width / height < 1 && headlineTop - top >= 270;
      const first = above ? top + Math.min(88, height * 0.1) : Math.max(top + 54, height * 0.3);
      const end = above ? headlineTop - 66 : height * 0.79;
      const spacing = (end - first) / 2;
      pivot = above ? 0.32 : 0.4;
      near = above ? 1.6 : 1;
      lanes = Array.from({ length: LANES }, (_, index) => {
        const y = first + index * spacing - top;
        const rim = radius - Math.sqrt(Math.max(0, radius ** 2 - (radius - y) ** 2));
        const outer = rim - Math.min(0.06 * width, 65) - label / 2;
        const limit = above ? 12 : box.right - frame.left + 20;
        return {
          cycle: Math.ceil((items.length - index) / LANES) * LANES * STEP,
          y,
          entry: rim + label * 0.62,
          turn: Math.max(limit + label * 0.55 - left, above ? Math.min(outer, width * 0.45 - left) : outer),
          exit: width - left + label * 0.75 + 24,
          slope: above ? (index - 1) * 0.025 : [-0.16, -Math.tan(axialTilt), 0.06][index],
          bow: Math.min(spacing * 0.14, 42),
        };
      });
      // Under the hand a number moves as far as the ground beneath it.
      const middle = lanes[1];
      follow = (radius * (1 - pivot) * SPAN) / Math.max(1, middle.exit - middle.turn);
      place();
    }

    function place() {
      const sweep = reduced.matches ? 0 : SWEEP * (1 - smooth(elapsed / SWEEP_TIME));
      const turned = moonControls.get(host)?.getTurned() ?? 0;
      const clock = elapsed - sweep + turned * follow;
      items.forEach((item, i) => {
        const { cycle, y, entry, turn, exit, slope, bow } = lanes[i % LANES];
        const since = clock - (i - 3.32) * STEP;
        const t = (((since % cycle) + cycle) % cycle) / SPAN;
        // On arrival everything starts behind the moon, not halfway across.
        const early = since < 0 && elapsed < SWEEP_TIME && !reduced.matches;
        const visible = ready && t < 1 && !early;
        if (visible !== shown[i]) {
          shown[i] = visible;
          item.style.visibility = visible ? "" : "hidden";
        }
        if (!visible) return;
        const back = t < pivot;
        // A circle seen from the side: at the turn both halves share a
        // vertical tangent, then the near side sweeps off the right edge.
        const phase = back ? t / pivot - 1 : (t - pivot) / (1 - pivot);
        const depth = Math.sin((phase * Math.PI) / 2);
        const dx = back
          ? (entry - turn) * depth ** 2
          : (exit - turn) * (1 - Math.cos((phase ** near * Math.PI) / 2));
        const v = y + bow * Math.sin((t - pivot) * Math.PI) + slope * dx;
        item.style.transform =
          `translate3d(${(turn + dx).toFixed(2)}px, ${v.toFixed(2)}px, 0) translate(-50%, -50%) ` +
          `rotate(-${axialTilt}rad) scale(${(1 + 0.13 * depth).toFixed(4)})`;
        // Further away, so a little dimmer.
        item.style.opacity = back ? (1 + 0.55 * depth).toFixed(3) : "1";
        item.style.zIndex = back ? "-1" : "1";
      });
    }

    const active = () => ready && !root.dataset.intro && !scene.hasAttribute("data-away") && !document.hidden;

    function tick(now: number) {
      frame = 0;
      if (!active()) {
        last = 0;
        return;
      }
      // Reduced motion: the numbers move only when the visitor turns the moon.
      if (last && !reduced.matches) elapsed += Math.min((now - last) / 1000, 0.1);
      last = now;
      place();
      wake();
    }
    function wake() {
      if (!frame && active()) frame = requestAnimationFrame(tick);
    }

    const resize = new ResizeObserver(layout);
    resize.observe(scene);
    resize.observe(moon);
    const observer = new MutationObserver(wake);
    observer.observe(root, { attributes: true, attributeFilter: ["data-intro"] });
    observer.observe(scene, { attributes: true, attributeFilter: ["data-away"] });
    document.addEventListener("visibilitychange", wake);
    reduced.addEventListener("change", layout);
    layout();
    // The moon is set up by the parent, a moment after this.
    let gone = false;
    const waiting = requestAnimationFrame(() => {
      void moonControls.get(host)?.ready.then(() => {
        if (gone) return;
        ready = true;
        place();
        wake();
      });
    });
    return () => {
      gone = true;
      cancelAnimationFrame(waiting);
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", wake);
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
