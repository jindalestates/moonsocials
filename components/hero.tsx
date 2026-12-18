"use client";

import { useEffect, useRef } from "react";
import { createMoon } from "./moon";
import { createMoonFloat } from "./moon-float";

export default function Hero() {
  const moonFloat = useRef<HTMLDivElement>(null);
  const moonHost = useRef<HTMLButtonElement>(null);

  useEffect(() => createMoon(moonHost.current!), []);
  useEffect(() => createMoonFloat(moonFloat.current!), []);

  return (
    <section className="scene" aria-labelledby="hero-title">
      <h1 id="hero-title" className="sr-only">
        Social media and branding agency in Mumbai
      </h1>
      {/* The wrapper takes the cursor effect; the moon inside takes the drag. */}
      <div className="moon-float" ref={moonFloat}>
        <button
          type="button"
          ref={moonHost}
          className="moon-host"
          aria-label="Turn the moon slightly by dragging horizontally or using the left and right arrow keys"
        />
      </div>
    </section>
  );
}
