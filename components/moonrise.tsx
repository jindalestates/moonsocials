"use client";

import { Fragment, useEffect, useRef } from "react";
import { stats } from "@/lib/content";
import "./moonrise.css";

// Set in the brand italic with a lime marker; one unit, so the stroke is unbroken.
const italic = new Set(["Chandni\u00a0Jindal"]);
const story =
  "Founder Chandni\u00a0Jindal has spent over eight years building brands on social, including Jio, Disney, Zee and L’Oréal. She finds the right strategy first, then makes work people stop for.".split(" ");

const smooth = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

/** A pale moon rises over the page, the story lights up word by word as it
    is read, and the numbers sit beneath it. Scroll position drives it all. */
export default function Moonrise() {
  const section = useRef<HTMLElement>(null);
  const dome = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    // Hold the elements: on leaving the page React clears the refs before this
    // effect is cleaned up, and one more frame can still paint in between.
    const root = section.current!, moon = dome.current!, copy = text.current!;
    const words = Array.from(copy.querySelectorAll<HTMLElement>("span"));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let seen = false;

    function paint() {
      frame = 0;
      if (reduced.matches) {
        moon.style.removeProperty("transform");
        words.forEach((word) => word.style.removeProperty("opacity"));
        return;
      }
      const h = window.innerHeight;
      const top = root.getBoundingClientRect().top;
      // The horizon flattens as the moon fills the screen.
      moon.style.transform = `scaleY(${(1 - 0.45 * smooth((h - top) / (h * 1.1))).toFixed(4)})`;
      // Reading runs from the lower part of the screen to just above centre.
      const box = copy.getBoundingClientRect();
      const read = (h * 0.86 - box.top) / (h * 0.42 + box.height);
      words.forEach((word, i) => {
        const light = smooth(read * (words.length + 5) - i > 0 ? (read * (words.length + 5) - i) / 5 : 0);
        word.style.opacity = (0.16 + 0.84 * light).toFixed(3);
      });
    }
    const queue = () => {
      if (seen && !frame) frame = requestAnimationFrame(paint);
    };
    const view = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (!frame) frame = requestAnimationFrame(paint);
    });
    view.observe(root);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    reduced.addEventListener("change", paint);
    return () => {
      cancelAnimationFrame(frame);
      view.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      reduced.removeEventListener("change", paint);
    };
  }, []);

  return (
    <section id="proof" className="moonrise" ref={section} aria-labelledby="proof-title">
      <div className="moonrise-dome" ref={dome} aria-hidden="true" />
      <div className="moonrise-body gutter">
        <svg className="moonrise-seal" viewBox="0 0 160 160" aria-hidden="true">
          <defs>
            <path id="seal-ring" d="M80 80m-62 0a62 62 0 1 1 124 0a62 62 0 1 1-124 0" />
          </defs>
          <g className="moonrise-ring">
            <text>
              <textPath href="#seal-ring" textLength="384" lengthAdjust="spacing">MOON SOCIALS · MUMBAI · MOON SOCIALS · MUMBAI ·</textPath>
            </text>
          </g>
          <path d="M92 55a27 27 0 1 0 14 44a31 31 0 0 1-14-44z" />
        </svg>
        <h2 id="proof-title" className="sr-only">Moon Socials in short</h2>
        <p className="moonrise-story" ref={text}>
          {story.map((word, i) => (
            <Fragment key={i}>
              <span>{italic.has(word) ? <em className="marker">{word}</em> : word}</span>{" "}
            </Fragment>
          ))}
        </p>
        <p className="moonrise-more">
          She started out as a marketing consultant for a fashion brand, and has since led digital
          work across fashion, lifestyle, luxury, e-commerce, education and entertainment. She also
          studied Social Media &amp; Digital Marketing online with Harvard Business School.
        </p>
        <ul className="moonrise-stats">
          {stats.map(({ value, label }) => (
            <li key={label}>
              <strong>{value}</strong>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
