"use client";

import { useEffect, useRef } from "react";

// Keep the original sky and its subtle parallax. The texture already has
// stars, so it doesn't need any extra point lights behind the text.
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
          <div className="space-track" />
        </div>
      </div>
    </div>
  );
}
