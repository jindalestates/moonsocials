"use client";

import { useEffect, useRef } from "react";
import { stars, embers } from "./ember-lights";

function timing(cycles: number, phase: number) {
  const duration = 80 / cycles;
  return {
    animationDuration: `${duration}s`,
    animationDelay: `${-phase * duration}s`,
  };
}

// Animating 200+ glowing star elements made every scroll frame expensive.
// Most stars are now painted once onto a canvas per tile; every ninth star
// stays an element and keeps twinkling.
const twinkles = (index: number) => index % 9 === 0;

function drawStars(canvas: HTMLCanvasElement) {
  const tile = canvas.parentElement!;
  const width = Math.round(tile.clientWidth);
  const height = Math.round(tile.clientHeight);
  if (!width || !height) return;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, width, height);
  // Match the old star: a 2px core with a soft blue glow, at about the
  // middle of its former twinkle range.
  const glow = 5;
  ctx.globalAlpha = 0.62;
  stars.forEach(([x, y], index) => {
    if (twinkles(index)) return;
    const cx = (x / 2048) * width;
    const cy = (y / 840) * height;
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, glow);
    gradient.addColorStop(0, "rgb(237 247 255 / 95%)");
    gradient.addColorStop(0.2, "rgb(204 237 255 / 55%)");
    gradient.addColorStop(1, "rgb(153 204 255 / 0%)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(cx, cy, glow, 0, Math.PI * 2);
    ctx.fill();
  });
}

function SkyTile() {
  return (
    <div className="space-tile">
      <canvas className="space-stars" />
      {embers.map(([x, y, radius, cycles, angle]) => (
        <b
          key={`${x}-${y}`}
          style={{
            left: `${(x / 2048) * 100}%`,
            top: `${(y / 840) * 100}%`,
            width: `${(4 * radius / 2048) * 100}%`,
            ...timing(cycles, angle / (2 * Math.PI) + 0.5),
          }}
        />
      ))}
      {stars.filter((_, index) => twinkles(index)).map(([x, y, cycles, phase]) => (
        <i
          key={`${x}-${y}`}
          style={{
            left: `${(x / 2048) * 100}%`,
            top: `${(y / 840) * 100}%`,
            ...timing(cycles, phase),
          }}
        />
      ))}
    </div>
  );
}

export default function SpaceBackground() {
  const sky = useRef<HTMLDivElement>(null);
  const depth = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const background = sky.current!;
    const layer = depth.current!;
    const desktop = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

    function reset() {
      layer.style.removeProperty("transform");
    }

    function move(event: PointerEvent) {
      // The intro drives this layer until it hands over to the homepage.
      if (event.pointerType !== "mouse" || document.documentElement.dataset.intro || background.hasAttribute("data-reels")) return;
      const x = 1 - (2 * event.clientX) / window.innerWidth;
      const y = 1 - (2 * event.clientY) / window.innerHeight;
      const distance = 8 / Math.max(1, Math.hypot(x, y));
      layer.style.transform = `translate3d(${x * distance}px, ${y * distance}px, 0)`;
    }

    function disconnect() {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", reset);
    }

    function sync() {
      background.classList.toggle("is-paused", document.hidden);
      disconnect();
      if (!desktop.matches) reset();
      if (desktop.matches && !document.hidden) {
        window.addEventListener("pointermove", move, { passive: true });
        document.documentElement.addEventListener("pointerleave", reset);
      }
    }

    // Paint the static stars, and repaint only when the tiles change size.
    const canvases = Array.from(background.querySelectorAll<HTMLCanvasElement>(".space-stars"));
    const paint = () => canvases.forEach(drawStars);
    const resize = new ResizeObserver(paint);
    canvases.forEach((canvas) => resize.observe(canvas.parentElement!));
    paint();

    sync();
    desktop.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      resize.disconnect();
      disconnect();
      desktop.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <div ref={sky} className="space-sky" aria-hidden="true">
      <div ref={depth} className="space-depth">
        <div className="space-axis">
          <div className="space-track">
            <SkyTile />
            <SkyTile />
          </div>
        </div>
      </div>
    </div>
  );
}
