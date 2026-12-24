import { introActive, moonControls } from "./moon";
import { createReelBackground } from "./universe/background";
import { ScrollTrigger } from "gsap/ScrollTrigger";

function smooth(start: number, end: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  // Ease to rest at both ends without concentrating speed in the middle.
  return t * t * (3 - 2 * t);
}

function reveal(chapter: HTMLElement, light: number, offset: number) {
  const opacity = String(Math.round(light * 10000) / 10000);
  if (opacity !== "0") chapter.style.setProperty("--drift", `${offset * 0.73}px`);
  if (chapter.style.getPropertyValue("--reveal") === opacity) return;
  chapter.style.setProperty("--reveal", opacity);
  if (opacity === "0") chapter.style.removeProperty("--drift");
  chapter.toggleAttribute("data-concealed", opacity === "0");
}

/** One scroll position drives the moon, chapter reveals and reel transitions. */
export function createMoonJourney(moon: HTMLElement) {
  const scene = moon.parentElement!;
  const sky = document.querySelector<HTMLElement>(".space-sky");
  const headline = scene.querySelector<HTMLElement>(".hero-line")!;
  const orbit = moon.querySelector<HTMLElement>(".moon-orbit")!;
  const about = document.getElementById("about")!;
  const services = document.getElementById("services")!;
  const work = document.getElementById("work")!;
  const reels = Array.from(work.querySelectorAll<HTMLElement>(".reel-stop"));
  const phone = work.querySelector<HTMLElement>(".reel-phone")!;
  const feed = phone.querySelector<HTMLElement>(".reel-feed")!;
  const universe = createReelBackground(document.querySelector<HTMLElement>(".reel-universe")!);
  const controls = moonControls.get(moon.querySelector<HTMLButtonElement>(".moon-host")!)!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let position = 0;

  // Read layout only on resize. The float's local transform belongs to the
  // pointer, so measure the original, untransformed centre for every leg.
  function measure() {
    const w = scene.clientWidth;
    const h = scene.clientHeight;
    const radius = moon.offsetWidth / 2;
    const styles = getComputedStyle(services);
    const stacked = styles.getPropertyValue("--stack-about").trim() === "1";
    const horizon = styles.getPropertyValue("--horizon").trim() === "1";
    const stops = reels.map((reel) => Math.round(reel.getBoundingClientRect().top + window.scrollY));
    const step = reels[0].offsetHeight;
    return {
      h, w, radius, stacked, stops, step,
      aboutTop: about.offsetTop,
      servicesTop: services.offsetTop,
      servicesEnd: services.offsetTop + Math.max(0, services.offsetHeight - step),
      homeX: moon.offsetLeft + 2 * radius,
      homeY: moon.offsetTop + radius,
      aboutX: stacked ? w * 0.12 : Math.min(w * 0.11, w * 0.43 - radius),
      aboutY: stacked ? h * 0.31 - radius : h * 0.54,
      servicesX: w / 2,
      servicesY: radius + h * (horizon ? 0.78 : 0.35),
    };
  }
  let layout = measure();

  function paint() {
    const { h, w, radius, stops, aboutTop, servicesTop, homeX, homeY, aboutX, aboutY, servicesX, servicesY } = layout;
    // The two crossings share a travel distance. The flight only starts
    // after the last service, one reel height before the first stop.
    const home = position / aboutTop;
    const first = smooth(0, 0.91, home);
    const departure = 1 + (position - servicesTop) / aboutTop;
    const second = smooth(layout.stacked ? 0.1 : 0.06, 0.98, departure);
    const step = layout.step;
    const arrival = 1 + (position - stops[0]) / step;
    const mix = smooth(0.02, 0.82, arrival);
    sky?.toggleAttribute("data-reels", mix === 1);
    controls.setHidden(mix === 1);
    // A phone's disc is wider than the viewport. Round the upper-right
    // corner on approach and follow the left edge on the way down.
    const across = layout.stacked ? smooth(0.18, 1, home) : first;
    const rise = layout.stacked ? smooth(0, 0.86, home) : first;
    const arc = layout.stacked ? (radius - w * 0.1) * Math.sin(second * Math.PI) : 0;
    const x = across * (aboutX - homeX) + second * (servicesX - aboutX) - arc - mix * w * 0.12;
    const y = rise * (aboutY - homeY) + second * (servicesY - aboutY)
      + mix * h * 0.68
      - h * 0.13 * Math.sin(rise * Math.PI) + h * 0.085 * Math.sin(second * Math.PI);
    // Individual translate composes with, and never replaces, the cursor transform.
    moon.style.translate = position ? `calc(50% + ${x}px) ${y}px` : "";
    moon.style.setProperty("--float-weight", String(1 - mix));

    if (arrival > 0) {
      // Lenis already eases the swipe. Write both visuals in this same tick,
      // including the first and last frame and any mid-swipe reversal.
      const index = Math.max(0, stops.findLastIndex((top) => position >= top));
      const next = stops[index + 1];
      const progress = next ? Math.max(0, position - stops[index]) / (next - stops[index]) : 0;
      const page = index + progress;
      feed.style.transform = `translate3d(0, ${-100 * page}%, 0)`;
      universe.update((Math.min(arrival, 1) + page) / stops.length, mix, true);
    } else {
      if (!reduced.matches) feed.style.removeProperty("transform");
      universe.update(0, 0, departure > 0.18);
    }

    headline.style.opacity = home ? String(1 - smooth(0.02, 0.34, home)) : "";
    scene.toggleAttribute("data-away", home >= 0.25);
    orbit.style.setProperty("--result-light", home > 0 && home < 0.25
      ? `opacity(${1 - smooth(0, 0.25, home)})` : "");

    // Let the heading lead each crossing. Stagger the copy in CSS so the
    // same sequence plays backwards when returning through the chapters.
    const enter = smooth(layout.stacked ? 0.4 : 0.59, 0.94, home);
    const leave = smooth(0.04, layout.stacked ? 0.3 : 0.41, departure);
    // On short screens, let oversized chapters scroll at native speed while
    // reading them. Only offset the incoming and outgoing parts of the move.
    const aboutOffset = Math.min(0, position - aboutTop) + Math.max(0, departure * aboutTop);
    const servicesOffset = Math.min(0, position - servicesTop) + Math.max(0, position - layout.servicesEnd);
    reveal(about, enter * (1 - leave), aboutOffset);
    reveal(services, smooth(0.53, 0.95, departure) * (1 - smooth(0, 0.42, arrival)), servicesOffset);
    // The entire display stays fixed once the camera reaches Work.
    const opacity = smooth(0.54, 0.96, arrival);
    work.style.setProperty("--stage-opacity", String(opacity));
    work.style.setProperty("--stage-visibility", opacity ? "visible" : "hidden");
  }

  function update() {
    if (introActive() || document.hidden) return;
    if (reduced.matches) {
      const atWork = window.scrollY >= layout.stops[0] - layout.step * 0.48;
      universe.update(0, atWork ? 1 : 0, false);
      sky?.toggleAttribute("data-reels", atWork);
      return;
    }
    const current = Math.max(0, Math.min(window.scrollY, layout.stops[layout.stops.length - 1]));
    if (current === position) return;
    position = current;
    paint();
  }

  function reset() {
    layout = measure();
    position = reduced.matches || introActive() ? 0 : Math.max(0, window.scrollY);
    paint();
    if (reduced.matches) update();
  }

  const trigger = ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: update,
    onRefresh: reset,
  });
  const resize = new ResizeObserver(reset);
  for (const element of [scene, moon, about, services, work, phone]) resize.observe(element);
  const intro = new MutationObserver(reset);
  intro.observe(document.documentElement, { attributeFilter: ["data-intro"] });
  reduced.addEventListener("change", reset);
  window.addEventListener("pageshow", reset);
  document.addEventListener("visibilitychange", reset);
  reset();

  return () => {
    universe.dispose();
    sky?.removeAttribute("data-reels");
    trigger.kill();
    resize.disconnect();
    intro.disconnect();
    reduced.removeEventListener("change", reset);
    window.removeEventListener("pageshow", reset);
    document.removeEventListener("visibilitychange", reset);
  };
}
