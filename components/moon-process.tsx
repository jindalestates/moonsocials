"use client";

import { useEffect, useRef } from "react";
import { processSteps } from "@/lib/content";
import "./moon-process.css";

const R = 100;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

/** The sunlit part of a waxing moon: 0 is new, 0.5 a half, 1 full. */
function phase(lit: number) {
  const bulge = Math.abs(1 - 2 * lit) * R;
  return `M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${bulge.toFixed(2)} ${R} 0 0 ${lit < 0.5 ? 0 : 1} 0 ${-R}Z`;
}

/** Where the pinned scroll has the giant title leave and the steps begin. */
const OPENING = 0.22;

/**
 * "How we work" as a moon that fills while you scroll. It stays in the middle
 * of the screen, drawn with construction lines, and each quarter brings one
 * step. Without motion (or script) the same steps read as a plain list.
 */
export default function MoonProcess() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = section.current!;
    const title = root.querySelector<HTMLElement>("h2")!;
    const steps = Array.from(root.querySelectorAll<HTMLElement>("li"));
    const lit = root.querySelector<SVGPathElement>("[data-lit]")!;
    const edge = root.querySelector<SVGEllipseElement>("[data-edge]")!;
    const drawing = root.querySelector<SVGGElement>("[data-drawing]")!;
    const handles = root.querySelector<SVGGElement>("[data-handles]")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    function draw(k: number) {
      lit.setAttribute("d", phase(k));
      edge.setAttribute("rx", (Math.abs(1 - 2 * k) * R).toFixed(2));
    }

    function paint() {
      frame = 0;
      if (reduced.matches) {
        title.style.removeProperty("transform");
        for (const step of steps) step.removeAttribute("style");
        draw(1);
        return;
      }
      const h = window.innerHeight;
      const box = root.getBoundingClientRect();
      const p = -box.top / Math.max(1, box.height - h);
      // The title slides in from the right, rests in full over the moon,
      // then leaves to the left before the first step.
      const arrive = 1 - (1 - clamp((p + 0.26) / 0.27)) ** 3;
      const depart = clamp((p - 0.11) / (OPENING - 0.11)) ** 2;
      const drift = 2 - 4 * clamp(p / 0.11);
      title.style.transform =
        `translate3d(calc(-50% + ${(105 * (1 - arrive) + drift - 105 * depart).toFixed(2)}vw), -50%, 0)`;
      title.style.visibility = arrive > 0 && depart < 1 ? "visible" : "hidden";

      const along = clamp((p - OPENING) / (1 - OPENING));
      draw(0.02 + 0.98 * smooth(along * 1.12));
      handles.setAttribute("transform", `rotate(${(along * 90).toFixed(2)})`);
      // Quiet under the title and once the moon is full.
      drawing.style.opacity = (0.3 + 0.7 * smooth(depart * 1.2) - 0.8 * smooth((along - 0.84) / 0.14)).toFixed(3);
      steps.forEach((step, i) => {
        const at = along * steps.length - i;
        const enter = p < OPENING - 0.03 && i === 0 ? 0 : smooth((at + 0.06) / 0.2);
        const leave = i === steps.length - 1 ? 0 : smooth((at - 0.82) / 0.14);
        const show = enter * (1 - leave);
        step.style.opacity = show.toFixed(3);
        step.style.visibility = show > 0 ? "visible" : "hidden";
        step.style.setProperty("--shift", ((1 - enter) * 34 - leave * 34).toFixed(1));
      });
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };
    let listening = false;
    const view = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting !== listening) {
        listening = entry.isIntersecting;
        if (listening) window.addEventListener("scroll", queue, { passive: true });
        else window.removeEventListener("scroll", queue);
      }
      queue();
    });
    view.observe(root);
    window.addEventListener("resize", queue);
    reduced.addEventListener("change", queue);
    return () => {
      cancelAnimationFrame(frame);
      view.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      reduced.removeEventListener("change", queue);
    };
  }, []);

  return (
    <section id="approach" className="moon-process" ref={section} aria-labelledby="approach-title">
      <div className="moon-process-stage gutter">
        <h2 id="approach-title">How we <em>work</em></h2>
        <svg className="moon-process-moon" viewBox="-160 -160 320 320" aria-hidden="true">
          <defs>
            <clipPath id="moon-phase"><path data-lit="" d={phase(1)} /></clipPath>
          </defs>
          <circle className="moon-body" r={R} />
          <image className="moon-dark" href="/bg/moon-disc.webp" x={-R} y={-R} width={R * 2} height={R * 2} />
          <image href="/bg/moon-disc.webp" x={-R} y={-R} width={R * 2} height={R * 2} clipPath="url(#moon-phase)" />
          <g className="moon-drawing" data-drawing="">
            {[-R, 0, R].map((v) => (
              <path key={v} className="moon-guide" d={`M${v} -158V158M-158 ${v}H158`} />
            ))}
            <circle className="moon-dots" r={R} />
            <ellipse className="moon-dots" data-edge="" rx={R} ry={R} />
            <g data-handles="">
              {[0, 90, 180, 270].map((turn) => (
                <g key={turn} transform={`rotate(${turn})`}>
                  <path className="moon-arm" d={`M-30 ${-R}H30`} />
                  <rect x={-2.6} y={-R - 2.6} width={5.2} height={5.2} />
                  <circle cx={-30} cy={-R} r={2.4} />
                  <circle cx={30} cy={-R} r={2.4} />
                </g>
              ))}
            </g>
          </g>
        </svg>
        <ol>
          {processSteps.map(([name, detail]) => (
            <li key={name}>
              <h3>{name}</h3>
              <p>{detail}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
