import { ScrollTrigger } from "gsap/ScrollTrigger";

function smooth(start: number, end: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

/**
 * A crater backdrop behind the reel showcase. It sits inside #work, so it
 * stacks above the moon scene and below the reel copy and videos. It fades in
 * as the first reel arrives, then pushes in slightly with every reel.
 * Only opacity and transform change per frame.
 */
export function createReelCrater(work: HTMLElement) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const reels = Array.from(work.querySelectorAll<HTMLElement>(".reel-stop"));
  const layer = document.createElement("div");
  layer.className = "reel-crater";
  layer.setAttribute("aria-hidden", "true");
  work.prepend(layer);
  // The 3D moon's own crater close-up is replaced by this image, so the
  // moon fades out as the backdrop fades in.
  const moon = document.querySelector<HTMLElement>(".scene .moon-float");

  let stops: number[] = [];
  let shown = "";

  function measure() {
    stops = reels.map((reel) => reel.getBoundingClientRect().top + window.scrollY);
    paint();
  }

  function paint() {
    if (!stops.length) return;
    const y = window.scrollY;
    const h = window.innerHeight;
    const first = stops[0];
    const last = stops[stops.length - 1];
    const opacity = smooth(first - h * 0.7, first - h * 0.08, y);
    // 0 at the first reel, 1 at the last: a slow push into the crater.
    const depth = reduced.matches || last === first ? 0 : smooth(first, last, y);
    const next = `${opacity.toFixed(3)}|${depth.toFixed(4)}`;
    if (next === shown) return;
    shown = next;
    layer.style.opacity = opacity.toFixed(3);
    layer.style.visibility = opacity > 0 ? "visible" : "hidden";
    layer.style.transform = `scale(${(1.02 + depth * 0.08).toFixed(4)})`;
    if (moon) {
      moon.style.opacity = opacity > 0 ? (1 - opacity).toFixed(3) : "";
      moon.style.visibility = opacity >= 1 ? "hidden" : "";
    }
  }

  const trigger = ScrollTrigger.create({ start: 0, end: "max", onUpdate: paint, onRefresh: measure });
  const resize = new ResizeObserver(measure);
  resize.observe(work);
  measure();

  return () => {
    trigger.kill();
    resize.disconnect();
    layer.remove();
    moon?.style.removeProperty("opacity");
    moon?.style.removeProperty("visibility");
  };
}
