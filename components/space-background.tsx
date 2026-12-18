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

function SkyTile() {
  return (
    <div className="space-tile">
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
      {stars.map(([x, y, cycles, phase]) => (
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
      if (event.pointerType !== "mouse" || document.documentElement.dataset.intro) return;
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

    sync();
    desktop.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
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
