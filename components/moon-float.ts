/**
 * The homepage moon's response to the cursor, applied to a wrapper so it
 * never competes with the intro or the moon's own rendering.
 *
 * - pointermove only records where the cursor is; the rAF loop eases towards
 *   it (about 0.08 per frame), so the moon feels weighty and never jitters.
 * - At most ~6° of tilt and ~12 px of shift; it drifts back to rest when the
 *   cursor leaves the window.
 * - Off during the intro, then fades in over ~0.6 s.
 * - Touch screens get a slow idle float instead; reduced motion gets neither.
 */
const TILT = 6;
const SHIFT = 12;
const FOLLOW = 0.08;
const FADE_IN = 0.6;

export function createMoonFloat(wrapper: HTMLElement) {
  const root = document.documentElement;
  const host = wrapper.querySelector<HTMLElement>(".moon-host")!;
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  let strength = 0;
  let frame = 0;
  let last = 0;

  const active = () => !host.inert && !root.dataset.intro && !reduced.matches && !document.hidden;

  function apply(time: number) {
    let tx = 0;
    let ty = 0;
    let rx = 0;
    let ry = 0;
    if (fine.matches) {
      tx = x * SHIFT;
      ty = y * SHIFT;
      rx = -y * TILT;
      ry = x * TILT;
    } else {
      // A slow idle float for touch screens.
      const phase = (time / 1000) * ((2 * Math.PI) / 9);
      ty = Math.sin(phase) * 6;
      rx = Math.sin(phase + 1.2) * 0.8;
    }
    const k = strength;
    // Settle the framing during the approach to the reel horizon.
    const weighted = (n: number, unit: string) => `calc(${(n * k).toFixed(3)}${unit} * var(--float-weight, 1))`;
    wrapper.style.transform =
      `perspective(1800px) translate3d(${weighted(tx, "px")},${weighted(ty, "px")},0) ` +
      `rotateX(${weighted(rx, "deg")}) rotateY(${weighted(ry, "deg")})`;
  }

  function tick(time: number) {
    frame = 0;
    if (!active()) {
      last = 0;
      return;
    }
    const dt = last ? Math.min((time - last) / 1000, 0.1) : 1 / 60;
    last = time;
    strength = Math.min(1, strength + dt / FADE_IN);
    const follow = 1 - Math.pow(1 - FOLLOW, dt * 60);
    x += (targetX - x) * follow;
    y += (targetY - y) * follow;
    apply(time);
    const settled =
      strength >= 1 && Math.abs(targetX - x) < 1e-4 && Math.abs(targetY - y) < 1e-4;
    // Touch keeps floating; the cursor effect sleeps once it has caught up.
    if (!settled || !fine.matches) wake();
  }

  function wake() {
    if (!frame && active()) frame = requestAnimationFrame(tick);
  }

  function move(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    targetX = (event.clientX / window.innerWidth) * 2 - 1;
    targetY = (event.clientY / window.innerHeight) * 2 - 1;
    wake();
  }

  function leave(event: PointerEvent) {
    if (event.relatedTarget) return;
    targetX = 0;
    targetY = 0;
    wake();
  }

  function rest() {
    targetX = 0;
    targetY = 0;
    wake();
  }

  function sync() {
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      strength = 0;
      wrapper.style.removeProperty("transform");
      return;
    }
    wake();
  }

  // Start (from zero) only once the intro has handed over.
  const introWatch = new MutationObserver(() => {
    if (!root.dataset.intro) {
      strength = 0;
      wake();
    }
  });
  introWatch.observe(root, { attributes: true, attributeFilter: ["data-intro"] });
  const visibility = new MutationObserver(sync);
  visibility.observe(host, { attributeFilter: ["inert"] });

  window.addEventListener("pointermove", move, { passive: true });
  document.addEventListener("pointerout", leave);
  window.addEventListener("blur", rest);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  fine.addEventListener("change", sync);
  wake();

  return () => {
    cancelAnimationFrame(frame);
    introWatch.disconnect();
    visibility.disconnect();
    window.removeEventListener("pointermove", move);
    document.removeEventListener("pointerout", leave);
    window.removeEventListener("blur", rest);
    document.removeEventListener("visibilitychange", sync);
    reduced.removeEventListener("change", sync);
    fine.removeEventListener("change", sync);
    wrapper.style.removeProperty("transform");
  };
}
