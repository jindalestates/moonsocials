"use client";

import { useEffect, useRef } from "react";
import { createMoon } from "./moon";
import { createMoonJourney } from "./moon-journey";
import MoonOrbit from "./moon-orbit";

export default function Hero() {
  const moonFloat = useRef<HTMLDivElement>(null);
  const moonHost = useRef<HTMLButtonElement>(null);

  useEffect(() => createMoon(moonHost.current!), []);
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
      {/* The numbers share the wrapper, so they can pass behind the moon. */}
      <div className="moon-float" ref={moonFloat}>
        <button
          type="button"
          ref={moonHost}
          className="moon-host"
          aria-label="Spin the moon on its axis by dragging it, or with the left and right arrow keys"
        />
        <MoonOrbit />
      </div>
    </section>
  );
}
