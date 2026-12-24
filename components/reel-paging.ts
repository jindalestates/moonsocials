import { reelEntry, reelMotion, smoothScroll } from "./smooth-scroll";

/**
 * Reels-style paging: inside the reel showcase, one scroll gesture (a wheel
 * flick, a trackpad swipe, a touch swipe or one key press) moves exactly one
 * reel. Outside the showcase, scrolling is untouched.
 *
 * - Trackpad momentum is absorbed: a new page needs a short pause in the
 *   wheel stream, so one long swipe never skips several reels.
 * - At the first and last reel, a gesture that points out of the showcase
 *   scrolls normally, so the page above and below stays reachable.
 * - The galaxy camera follows the scroll position, so it animates
 *   with every page.
 */
const GESTURE_GAP_MS = 220;
const SWIPE_PX = 40;

export function createReelPaging(work: HTMLElement) {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const reels = Array.from(work.querySelectorAll<HTMLElement>(".reel-stop"));
  let stops: number[] = [];
  let lastWheel = -Infinity;
  let lastDelta = 0;
  let destination: number | null = null;
  let touch: { y: number; start: number; target: number | null; decided: boolean } | null = null;

  function measure() {
    stops = reels.map((reel) => Math.round(reel.getBoundingClientRect().top + window.scrollY));
  }

  const blocked = (target: EventTarget | null) =>
    reduced.matches || !smoothScroll.lenis || !!root.dataset.intro ||
    !!document.querySelector("dialog[open]") ||
    (target instanceof Element && !!target.closest("[data-lenis-prevent], dialog"));

  /** The stop to move to for a gesture, or null to scroll normally. */
  function targetFor(direction: 1 | -1): number | null {
    if (!stops.length) return null;
    const y = window.scrollY;
    const h = window.innerHeight;
    const first = stops[0];
    const last = stops[stops.length - 1];
    // Only page while a reel fills (or is about to fill) the screen.
    if (y < first - h - 2 || y > last + 2) return null;
    if (direction > 0) {
      const next = stops.find((stop) => stop > y + 2);
      return next ?? null;
    }
    if (y <= first + 2) return null; // Leave the showcase upwards normally.
    const previous = [...stops].reverse().find((stop) => stop < y - 2);
    return previous ?? null;
  }

  function go(top: number, pace = 1) {
    const lenis = smoothScroll.lenis;
    if (!lenis || lenis.isStopped) return;
    if (lenis.isLocked) {
      // Ignore repeated momentum but let a deliberate reversal retrace the
      // flight from the current frame, without finishing the outgoing move.
      if (destination === null || (destination - window.scrollY) * (top - window.scrollY) >= 0) return;
    }
    // A native anchor jump or scrollbar drag can land between Lenis frames.
    if (lenis.isLocked || Math.abs(lenis.animatedScroll - window.scrollY) > 1) lenis.reset();
    const distance = Math.abs(window.scrollY - top) / window.innerHeight;
    const motion = window.scrollY < stops[0] - 2 ? reelEntry : reelMotion;
    destination = top;
    lenis.scrollTo(top, {
      easing: motion.easing,
      duration: motion.duration * Math.sqrt(Math.min(1, distance)) * pace,
      lock: true,
      onComplete: () => { destination = null; },
    });
  }

  function onWheel(event: WheelEvent) {
    if (event.ctrlKey || Math.abs(event.deltaY) < Math.abs(event.deltaX) || blocked(event.target)) return;
    if (event.deltaY === 0) return;
    const target = targetFor(event.deltaY > 0 ? 1 : -1);
    if (target === null) return;
    // Inside the showcase every wheel event is ours, including momentum.
    event.preventDefault();
    event.stopPropagation();
    const now = performance.now();
    const gap = now - lastWheel;
    // A busy graphics thread can deliver the tail of one trackpad flick
    // after the page has settled. Ignore that declining tail, not reversals.
    const continuing = Math.sign(event.deltaY) === Math.sign(lastDelta);
    const tail = gap < 1100 && continuing
      && Math.abs(event.deltaY) < Math.abs(lastDelta) * 0.55;
    lastWheel = now;
    lastDelta = event.deltaY;
    if (tail || (continuing && gap < GESTURE_GAP_MS)) return;
    // A light wheel gesture leaves more time to see the stars pass. Keep
    // the same camera route and one reel per gesture for a fast flick.
    const pixels = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
    go(target, 1 + 0.22 * Math.max(0, 1 - pixels / 100));
  }

  function onKey(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || blocked(event.target)) return;
    const el = event.target instanceof Element ? event.target : null;
    const typing = el?.closest("input, textarea, select, [contenteditable], video, button, a");
    let direction: 1 | -1 | 0 = 0;
    if (event.key === "ArrowDown" || event.key === "PageDown") direction = 1;
    else if (event.key === "ArrowUp" || event.key === "PageUp") direction = -1;
    else if (event.key === " " && !typing) direction = event.shiftKey ? -1 : 1;
    if (!direction || el?.closest("input, textarea, select, [contenteditable], video")) return;
    const target = targetFor(direction);
    if (target === null) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) go(target);
  }

  function onTouchStart(event: TouchEvent) {
    if (touch) cancelSwipe();
    touch = event.touches.length === 1 && !blocked(event.target) && !smoothScroll.lenis?.isLocked
      ? { y: event.touches[0].clientY, start: window.scrollY, target: null, decided: false }
      : null;
  }

  function onTouchMove(event: TouchEvent) {
    if (event.touches.length !== 1) cancelSwipe();
    if (!touch) return;
    const dy = touch.y - event.touches[0].clientY;
    if (!touch.decided) {
      if (Math.abs(dy) < 6) return;
      touch.decided = true;
      touch.target = targetFor(dy > 0 ? 1 : -1);
    }
    if (touch.target === null || !event.cancelable) return;
    event.preventDefault();
    // Inside Work, scrub the phone and camera under the finger.
    // Keep the separate entry animation from Services on release.
    if (touch.start < stops[0] - 2) return;
    const distance = touch.target - touch.start;
    const fraction = Math.max(0, Math.min(1, dy / distance));
    smoothScroll.lenis?.scrollTo(touch.start + fraction * distance, { immediate: true });
  }

  function onTouchEnd(event: TouchEvent) {
    if (!touch) return;
    const dy = touch.y - event.changedTouches[0].clientY;
    const { start, target } = touch;
    touch = null;
    if (target === null) return;
    const committed = dy * Math.sign(target - start) >= SWIPE_PX;
    go(committed ? target : start);
  }

  function cancelSwipe() {
    if (touch?.target != null) go(touch.start);
    touch = null;
  }

  measure();
  const resize = new ResizeObserver(measure);
  resize.observe(work);
  resize.observe(document.body);
  window.addEventListener("wheel", onWheel, { capture: true, passive: false });
  window.addEventListener("keydown", onKey, { capture: true });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });
  window.addEventListener("touchend", onTouchEnd, { passive: true });
  window.addEventListener("touchcancel", cancelSwipe, { passive: true });

  return () => {
    resize.disconnect();
    window.removeEventListener("wheel", onWheel, { capture: true });
    window.removeEventListener("keydown", onKey, { capture: true });
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove, { capture: true });
    window.removeEventListener("touchend", onTouchEnd);
    window.removeEventListener("touchcancel", cancelSwipe);
  };
}
