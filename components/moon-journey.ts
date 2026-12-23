import { introActive, moonControls } from "./moon";
import { craterView } from "./crater-camera";
import { ScrollTrigger } from "gsap/ScrollTrigger";

function smooth(start: number, end: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  // Zero velocity and acceleration at the ends of a move, in both directions.
  return t * t * t * (t * (6 * t - 15) + 10);
}

function reveal(chapter: HTMLElement, light: number) {
  const opacity = String(Math.round(light * 10000) / 10000);
  if (chapter.style.getPropertyValue("--reveal") === opacity) return;
  chapter.style.setProperty("--reveal", opacity);
  chapter.toggleAttribute("data-concealed", opacity === "0");
}

/** One scroll position drives the moon, chapter reveals and reel transitions. */
export function createMoonJourney(moon: HTMLElement) {
  const scene = moon.parentElement!;
  const headline = scene.querySelector<HTMLElement>(".hero-line")!;
  const orbit = moon.querySelector<HTMLElement>(".moon-orbit")!;
  const about = document.getElementById("about")!;
  const services = document.getElementById("services")!;
  const work = document.getElementById("work")!;
  const reels = Array.from(work.querySelectorAll("article"));
  const videos = reels.map((reel) => reel.querySelector("video")!);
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
    const rim = h * (stacked ? 0.8 : 0.745);
    const stops = reels.map((reel) => work.offsetTop + reel.offsetTop);
    // Measure untransformed frames. Both sides of the orbit travel below
    // the lunar limb, even where the horizon curves down near the edges.
    const approach = videos.map((video, i) => {
      const span = i ? stops[i] - stops[i - 1] : Math.min(about.offsetTop, h);
      const exitSpan = stops[i + 1] - stops[i] || span;
      const drop = rim - video.offsetTop + h * 0.14;
      const center = video.offsetLeft + video.offsetWidth / 2;
      const wing = Math.min(video.offsetWidth * 0.61, w * 0.24);
      const orbitCenter = (w / 2 - center) * 0.41;
      return { span, exitSpan, drop, wing, orbitCenter, lastDistance: null as number | null };
    });
    return {
      h, w, radius, stacked, horizon, rim, stops, approach,
      aboutTop: about.offsetTop,
      servicesTop: services.offsetTop,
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
    const first = smooth(0, aboutTop * 0.94, position);
    const step = Math.min(aboutTop, h);
    const departure = (position - servicesTop + step) / step;
    const second = smooth(0.12, 0.96, departure);
    const arrival = (position - stops[0] + step) / step;
    const mix = smooth(0.04, 1, arrival);
    // A phone's disc is wider than the viewport. Round the upper-right
    // corner on approach and follow the left edge on the way down.
    const across = layout.stacked ? smooth(0.32, 0.96, position / aboutTop) : first;
    const rise = layout.stacked ? smooth(0, 0.76, position / aboutTop) : first;
    const arc = layout.stacked ? (radius - w * 0.1) * Math.sin(second * Math.PI) : 0;
    const x = across * (aboutX - homeX) + second * (servicesX - aboutX) - arc;
    const y = rise * (aboutY - homeY) + second * (servicesY - aboutY)
      + mix * (layout.rim + radius - servicesY)
      - h * 0.13 * Math.sin(rise * Math.PI) + h * 0.085 * Math.sin(second * Math.PI);
    // Individual translate composes with, and never replaces, the cursor transform.
    moon.style.translate = position ? `calc(50% + ${x}px) ${y}px` : "";
    moon.style.setProperty("--float-weight", String(1 - mix));

    if (mix > 0) {
      const index = Math.max(0, stops.findLastIndex((top) => position >= top));
      const next = stops[index + 1];
      // The first crater is already framed during the approach from Services.
      const progress = next ? (position - stops[index]) / (next - stops[index]) : 0;
      // Concentrate the forward roll in the middle of the glide. The moon
      // comes to rest just before the video settles, in either direction.
      const roll = smooth(0.025, 0.975, progress);
      const framing = (layout.stacked ? 0.22 : 0.37) * step;
      controls.setCrater(craterView(index, roll, mix, framing / radius));
    } else {
      controls.setCrater(null);
    }

    const home = position / aboutTop;
    headline.style.opacity = home ? String(1 - smooth(0.01, 0.29, home)) : "";
    scene.toggleAttribute("data-away", home >= 0.19);
    orbit.style.setProperty("--result-light", home > 0 && home < 0.19
      ? `opacity(${1 - smooth(0, 0.19, home)})` : "");

    // Let the heading lead each crossing. Stagger the copy in CSS so the
    // same sequence plays backwards when returning through the chapters.
    const enter = smooth(layout.stacked ? 0.35 : 0.46, 0.83, home);
    const leave = smooth(0.04, layout.stacked ? 0.33 : 0.48, departure);
    reveal(about, enter * (1 - leave));
    reveal(services, smooth(layout.horizon ? 0.45 : 0.4, 0.94, departure) * (1 - smooth(0, 0.38, arrival)));
    for (const [i, reel] of reels.entries()) {
      const path = layout.approach[i];
      // Keep offscreen reels idle. A new measurement invalidates the cache.
      const offset = stops[i] - position;
      const span = offset < 0 ? path.exitSpan : path.span;
      const distance = Math.max(-1, Math.min(1, offset / span));
      if (distance === path.lastDistance) continue;
      path.lastDistance = distance;
      // Cancel the article's vertical scroll for the film only. Opposite
      // branches of the same arc meet at the original, face-on frame.
      const phase = Math.abs(distance);
      const depth = smooth(0, 0.84, phase);
      const side = Math.sin(distance * Math.PI);
      const lift = depth * path.drop - distance * span;
      const drift = path.orbitCenter * depth - side * path.wing;
      reel.style.setProperty("--depth", String(depth));
      reel.style.setProperty("--frame", String(1 - smooth(0.57, 0.81, phase)));
      reel.style.setProperty("--drift", `${drift}px`);
      reel.style.setProperty("--lift", `${lift}px`);
      reel.style.setProperty("--yaw", `${side * 26}deg`);
      reveal(reel, 1 - smooth(0.08, 0.48, phase));
    }
  }

  function update() {
    if (reduced.matches || introActive() || document.hidden) return;
    const current = Math.max(0, Math.min(window.scrollY, layout.stops[layout.stops.length - 1]));
    if (current === position) return;
    position = current;
    paint();
  }

  function reset() {
    layout = measure();
    position = reduced.matches || introActive() ? 0 : Math.max(0, window.scrollY);
    paint();
  }

  const trigger = ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: update,
    onRefresh: reset,
  });
  const resize = new ResizeObserver(reset);
  for (const element of [scene, moon, about, services, work]) resize.observe(element);
  const intro = new MutationObserver(reset);
  intro.observe(document.documentElement, { attributeFilter: ["data-intro"] });
  reduced.addEventListener("change", reset);
  window.addEventListener("pageshow", reset);
  document.addEventListener("visibilitychange", reset);
  reset();

  return () => {
    trigger.kill();
    resize.disconnect();
    intro.disconnect();
    reduced.removeEventListener("change", reset);
    window.removeEventListener("pageshow", reset);
    document.removeEventListener("visibilitychange", reset);
  };
}
