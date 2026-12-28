"use client";

import { useEffect, useRef } from "react";
import { createMoon } from "./moon";
import { createMoonFloat } from "./moon-float";
import { createMoonJourney } from "./moon-journey";
import MoonOrbit from "./moon-orbit";

export default function Hero() {
  const moonFloat = useRef<HTMLDivElement>(null);
  const moonHost = useRef<HTMLButtonElement>(null);

  useEffect(() => createMoon(moonHost.current!), []);
  useEffect(() => createMoonFloat(moonFloat.current!), []);
  useEffect(() => createMoonJourney(moonFloat.current!), []);

  return (
    <section className="scene" aria-labelledby="hero-title">
      <div className="hero-copy">
        <h1 id="hero-title" className="hero-line">
          <span className="hero-line-bold">Brands<br /> people</span>
          <em className="hero-line-serif"> <span className="hero-mark">stop scrolling</span> for</em>
        </h1>
        <div className="hero-intro">
          <p>Brand strategy, design and social content from our studio in Mumbai.</p>
        </div>
      </div>
      {/* The wrapper takes the cursor effect; the moon inside takes the drag. */}
      <div className="moon-float" ref={moonFloat}>
        <button
          type="button"
          ref={moonHost}
          className="moon-host"
          aria-label="Turn the moon slightly by dragging horizontally or using the left and right arrow keys"
        />
        <MoonOrbit />
      </div>
    </section>
  );
}
