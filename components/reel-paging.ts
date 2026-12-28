import { reelEntry, reelMotion, smoothScroll } from "./smooth-scroll";
import { createWheelReader, wheelPixels } from "./wheel-stream";

/**
 * Reels-style paging: inside the reel showcase, one scroll gesture (a wheel
 * flick, a trackpad swipe, a touch swipe or one key press) moves exactly one
 * reel. Outside the showcase, scrolling is untouched.
 *
 * - On a trackpad the film follows the fingers from the first movement, then
 *   snaps on once the swipe is far enough, or springs back if it is not.
 * - Momentum left over from a swipe never skips a reel, but a fresh swipe or a
 *   change of direction counts at once, even while the last page is moving.
 * - Scrolling in from above or below always comes to rest on the first or the
 *   last reel, however hard the page was thrown.
 * - At the first and last reel, a new gesture that points out of the showcase
 *   scrolls normally, so the page above and below stays reachable.
 * - With a mouse, the reel can also be dragged: the film stays under the
 *   cursor, and a short flick or a longer pull moves on to the next one.
 * - The galaxy camera follows the scroll position, so it animates
 *   with every page.
 */
/** A gesture ends after this long without movement. */
const PAUSE_MS = 110;
const NOTCH_PAUSE_MS = 260;
/** Speed is averaged over at least this long. */
const WINDOW_MS = 120;
/** A wheel that keeps spinning steadily rests this long on each reel. */
const DWELL_MS = 1150;
/** Share of the screen a swipe travels before it carries to the next reel. */
const COMMIT = 0.13;
/** Leaves quickly, so it picks up the speed of the hand, then lands softly. */
const settle = { duration: 0.78, easing: (t: number) => 1 - (1 - t) ** 3 };
const SWIPE_PX = 40;

export function createReelPaging(work: HTMLElement) {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const reels = Array.from(work.querySelectorAll<HTMLElement>(".reel-stop"));
  let stops: number[] = [];
  const isTrackpad = createWheelReader();
  /**
   * The wheel gesture in progress. It is judged by speed (px per ms), not by
   * the size of each event: a busy browser merges several events into one, and
   * a bigger event would look like a new swipe.
   */
  let swipe: {
    direction: number; start: number; target: number | null; moved: number;
    paged: boolean; pagedAt: number; speed: number; peak: number; low: number;
    /** Recent events, and when the speed last began to climb again. */
    recent: { at: number; size: number }[]; climb: number; climbs: number;
  } | null = null;
  let swipeAt = -Infinity;
  let pause = 0;
  let destination: number | null = null;
  let touch: { y: number; start: number; target: number | null; decided: boolean; held: boolean } | null = null;
  /** What last set the page moving, while it may still be coasting. */
  let coast: { by: "wheel" | "touch"; at: number } | null = null;
  let lastY = window.scrollY;

  function measure() {
    stops = reels.map((reel) => Math.round(reel.getBoundingClientRect().top + window.scrollY));
  }

  let grab: { id: number; y: number; at: number; from: number; index: number; speed: number; moved: boolean } | null = null;
  let dragged = false;

  const blocked = (target: EventTarget | null) =>
    reduced.matches || !smoothScroll.lenis || !!root.dataset.intro ||
    !!document.querySelector("dialog[open]") ||
    (target instanceof Element && !!target.closest("[data-lenis-prevent], dialog"));

  /** Where a page is moving to, if it still is: a link or key can cut in. */
  const heading = () => (smoothScroll.lenis?.isLocked ? destination : null);

  /** The stop to move to for a gesture, or null to scroll normally. */
  function targetFor(direction: 1 | -1): number | null {
    if (!stops.length) return null;
    // Mid-flight, count from where the page is heading.
    const y = heading() ?? window.scrollY;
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

  function go(top: number, pace = 1, move?: typeof settle) {
    const lenis = smoothScroll.lenis;
    if (!lenis || lenis.isStopped) return;
    // A native anchor jump or scrollbar drag can land between Lenis frames.
    if (Math.abs(lenis.animatedScroll - window.scrollY) > 1) lenis.reset();
    const distance = Math.abs(window.scrollY - top) / window.innerHeight;
    if (distance * window.innerHeight < 0.5) {
      destination = null;
      return;
    }
    const motion = move ?? (window.scrollY < stops[0] - 2 ? reelEntry : reelMotion);
    destination = top;
    lenis.scrollTo(top, {
      easing: motion.easing,
      duration: motion.duration * Math.max(0.45, Math.sqrt(Math.min(1, distance))) * pace,
      lock: true,
      // Take over from a page that is still moving, from where it is now.
      force: true,
      onComplete: () => { destination = null; },
    });
  }

  function endSwipe() {
    if (swipe && !swipe.paged && swipe.target !== null) go(swipe.start, 0.8, settle);
    swipe = null;
  }

  function onWheel(event: WheelEvent) {
    if (event.ctrlKey || Math.abs(event.deltaY) < Math.abs(event.deltaX) || event.deltaY === 0) return;
    if (blocked(event.target)) return;
    // The page may have coasted since the last scroll event was sent.
    onScroll();
    const delta = wheelPixels(event);
    const direction = delta > 0 ? 1 : -1;
    const size = Math.abs(delta);
    const trackpad = isTrackpad(event);
    const now = event.timeStamp;
    const gap = now - swipeAt;
    swipeAt = now;
    coast = { by: "wheel", at: performance.now() };
    window.clearTimeout(pause);

    if (swipe) {
      // Averaged over a stretch of real time. After a frozen moment events
      // arrive late, merged or bunched, and one alone says nothing.
      const { recent } = swipe;
      recent.push({ at: now, size });
      while (recent.length > 2 && now - recent[1].at >= WINDOW_MS) recent.shift();
      const speed = recent.slice(1).reduce((sum, item) => sum + item.size, 0) / Math.max(16, now - recent[0].at);
      const steady = Math.max(speed, swipe.speed);
      const since = now - swipe.pagedAt;
      const turned = direction !== swipe.direction && size > 2;
      // Momentum only fades. Clearly picking up again is a new swipe.
      const climbing = swipe.low < swipe.peak * 0.5 && speed > swipe.low * 2 + 0.3;
      if (!climbing) swipe.climbs = 0;
      else if (!swipe.climbs++) swipe.climb = now;
      const again = swipe.paged && since > 350 && swipe.climbs >= 4 && now - swipe.climb >= 40;
      // A busy moment can also split one gesture in two. What follows soon
      // after a page, or keeps fading, still belongs to it.
      const rest = swipe.paged && gap < 900
        && (trackpad ? since < 650 || speed <= swipe.low * 1.4 + 0.1 : since < 450);
      // After a frozen moment one event carries all the movement it missed.
      const frozen = recent.length > 2 && size / gap >= swipe.low * 0.4;
      const ended = gap > (trackpad ? PAUSE_MS : NOTCH_PAUSE_MS) && !rest && !frozen;
      if (turned || again || ended) {
        if (turned && !swipe.paged && swipe.target !== null) destination = null;
        swipe = null;
      } else {
        swipe.speed = speed;
        if (speed > swipe.peak || swipe.peak === 0) swipe.peak = swipe.low = speed;
        else swipe.low = Math.min(swipe.low, steady);
        // Still spinning at full speed: go on, one reel at a time. Leaving the
        // showcase always takes a new gesture.
        if (swipe.paged && since > DWELL_MS && speed > swipe.peak * 0.7 && targetFor(direction) !== null) {
          swipe.paged = false;
          swipe.target = null;
          swipe.moved = 0;
        }
      }
    }
    if (!swipe) {
      swipe = { direction, start: window.scrollY, target: null, moved: 0, paged: false, pagedAt: -Infinity, speed: 0, peak: 0, low: 0, recent: [{ at: now, size }], climb: 0, climbs: 0 };
    }

    if (!swipe.paged && swipe.target === null) {
      const last = stops[stops.length - 1];
      // Rising momentum from the sections below comes to rest on the last reel.
      const below = direction < 0 && swipe.start > last + 2 && window.scrollY <= last + 2;
      const target = below ? last : targetFor(direction);
      // Outside the showcase, or leaving it: the page scrolls as normal.
      if (target === null) {
        if (heading() === null) return;
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      swipe.target = target;
      // A notch turns the page at once. So does a swipe between two stops
      // that is already moving on.
      if (!trackpad || below || heading() !== null) {
        swipe.paged = true;
        swipe.pagedAt = now;
        go(target, 1, settle);
      } else {
        // Always a reel to spring back to, even if the last page had not quite
        // settled. Only on the way in is it wherever the page was.
        const y = window.scrollY;
        swipe.start = y < stops[0] - 2 ? y
          : stops.reduce((near, stop) => (Math.abs(stop - y) < Math.abs(near - y) ? stop : near));
      }
    }
    event.preventDefault();
    event.stopPropagation();
    if (swipe.paged || swipe.target === null) return;

    swipe.moved += size;
    const span = Math.abs(swipe.target - swipe.start);
    if (swipe.moved >= Math.min(span, window.innerHeight * COMMIT)) {
      swipe.paged = true;
      swipe.pagedAt = now;
      go(swipe.target, window.scrollY < stops[0] - 2 ? 1.35 : 1, settle);
      return;
    }
    smoothScroll.lenis?.scrollTo(swipe.start + swipe.moved * direction, { immediate: true, force: true });
    pause = window.setTimeout(endSwipe, PAUSE_MS);
  }

  /** Stop a thrown page dead, then bring it to a reel. */
  function land(top: number) {
    // Hiding the overflow for a moment is the one way to end a touch fling. Not
    // for a wheel: there it would remove the scrollbar and shift the layout.
    if (coast?.by === "touch") {
      root.style.overflow = "hidden";
      requestAnimationFrame(() => requestAnimationFrame(() => root.style.removeProperty("overflow")));
    }
    coast = null;
    // The rest of this gesture has done its work.
    if (swipe) Object.assign(swipe, { paged: true, pagedAt: performance.now(), target: top });
    go(top, 1, settle);
  }

  /** Momentum from another section must not carry past the reels. */
  function onScroll() {
    const y = window.scrollY;
    const from = lastY;
    lastY = y;
    const lenis = smoothScroll.lenis;
    if (!coast || !lenis || !stops.length || lenis.isLocked || lenis.userData?.link || touch || grab || blocked(null)) return;
    if (performance.now() - coast.at > 4000) return;
    const h = window.innerHeight;
    const wheel = coast.by === "wheel";
    // A jump, by a link or the scrollbar, is not momentum. A wheel is known to
    // be coasting, however far a slow frame carries it.
    if (!wheel && Math.abs(y - from) > h * 0.9) return;
    if (wheel && lenis.isScrolling !== "smooth") return;
    const reach = wheel ? lenis.targetScroll : y + (y - from) * 6;
    const first = stops[0];
    const last = stops[stops.length - 1];
    const catches = (edge: number, sign: 1 | -1) =>
      (from - edge) * sign < -2 && (reach - edge) * sign > 2 && (y - edge) * sign > -h * (wheel ? 1.5 : 0.5);
    if (y > from && catches(first, 1)) land(first);
    else if (y < from && catches(last, -1)) land(last);
  }

  function onKey(event: KeyboardEvent) {
    coast = null;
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
    coast = null;
    // A swipe that begins while a page is turning is held, then counted when
    // the finger lifts. Left to the browser, it would throw the page onwards.
    touch = event.touches.length === 1 && !blocked(event.target)
      ? { y: event.touches[0].clientY, start: window.scrollY, target: null, decided: false, held: heading() !== null }
      : null;
  }

  function onTouchMove(event: TouchEvent) {
    if (event.touches.length !== 1) cancelSwipe();
    if (!touch) return;
    if (touch.held) {
      if (event.cancelable) event.preventDefault();
      return;
    }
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
    const { start, target, held } = touch;
    touch = null;
    if (held) {
      const next = Math.abs(dy) >= SWIPE_PX ? targetFor(dy > 0 ? 1 : -1) : null;
      if (next !== null) go(next);
      return;
    }
    if (target === null) {
      coast = { by: "touch", at: performance.now() };
      lastY = window.scrollY;
      const last = stops[stops.length - 1];
      if (start < stops[0] - 2 && window.scrollY > stops[0] + 2) land(stops[0]);
      else if (start > last + 2 && window.scrollY < last - 2) land(last);
      return;
    }
    const committed = dy * Math.sign(target - start) >= SWIPE_PX;
    go(committed ? target : start);
  }

  function cancelSwipe() {
    if (touch?.target != null) go(touch.start);
    touch = null;
  }

  function onPointerDown(event: PointerEvent) {
    dragged = false;
    if (event.pointerType === "mouse") coast = null;
    if (event.pointerType !== "mouse" || event.button !== 0 || blocked(event.target) || smoothScroll.lenis?.isLocked) return;
    if (event.target instanceof Element && event.target.closest("a, input, header, button:not(.reel-playback)")) return;
    const index = stops.findIndex((stop) => Math.abs(stop - window.scrollY) <= 2);
    if (index < 0) return;
    grab = { id: event.pointerId, y: event.clientY, at: event.timeStamp, from: event.clientY, index, speed: 0, moved: false };
  }

  function onPointerMove(event: PointerEvent) {
    if (!grab || grab.id !== event.pointerId) return;
    const dy = grab.from - event.clientY;
    if (!grab.moved) {
      if (Math.abs(dy) < 6) return;
      grab.moved = dragged = true;
      root.dataset.reelDrag = "";
      getSelection()?.removeAllRanges();
    }
    const dt = Math.max(1, event.timeStamp - grab.at);
    grab.speed = grab.speed * 0.5 + ((grab.y - event.clientY) / dt) * 0.5;
    grab.y = event.clientY;
    grab.at = event.timeStamp;
    const start = stops[grab.index];
    const next = stops[grab.index + Math.sign(dy)];
    // Match the film to the hand: a full phone height is a full reel.
    const height = work.querySelector<HTMLElement>(".reel-feed")!.offsetHeight;
    const fraction = next === undefined ? 0 : Math.min(1, Math.abs(dy) / height);
    smoothScroll.lenis?.scrollTo(start + fraction * ((next ?? start) - start), { immediate: true });
  }

  function endGrab(event: PointerEvent) {
    if (!grab || grab.id !== event.pointerId) return;
    const { from, index, moved, at, speed } = grab;
    grab = null;
    if (!moved) return;
    delete root.dataset.reelDrag;
    const dy = from - event.clientY;
    const direction = Math.sign(dy);
    const height = work.querySelector<HTMLElement>(".reel-feed")!.offsetHeight;
    const flick = event.timeStamp - at < 80 && speed * direction > 0.35;
    const committed = event.type === "pointerup" && (flick || Math.abs(dy) > height * 0.18);
    go((committed ? stops[index + direction] : undefined) ?? stops[index], 0.8);
  }

  // Letting go over the film must not also play or pause it.
  function onClick(event: MouseEvent) {
    if (!dragged) return;
    dragged = false;
    event.preventDefault();
    event.stopPropagation();
  }

  measure();
  const resize = new ResizeObserver(measure);
  resize.observe(work);
  resize.observe(document.body);
  window.addEventListener("wheel", onWheel, { capture: true, passive: false });
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("keydown", onKey, { capture: true });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });
  window.addEventListener("touchend", onTouchEnd, { passive: true });
  window.addEventListener("touchcancel", cancelSwipe, { passive: true });
  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", endGrab);
  window.addEventListener("pointercancel", endGrab);
  window.addEventListener("click", onClick, { capture: true });

  return () => {
    window.clearTimeout(pause);
    resize.disconnect();
    window.removeEventListener("wheel", onWheel, { capture: true });
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("keydown", onKey, { capture: true });
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove, { capture: true });
    window.removeEventListener("touchend", onTouchEnd);
    window.removeEventListener("touchcancel", cancelSwipe);
    window.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", endGrab);
    window.removeEventListener("pointercancel", endGrab);
    window.removeEventListener("click", onClick, { capture: true });
    delete root.dataset.reelDrag;
  };
}
