const clamp = (low: number, high: number, value: number) => Math.max(low, Math.min(high, value));
const smooth = (value: number) => {
  const t = clamp(0, 1, value);
  return t * t * (3 - 2 * t);
};

/** Cards per second climbing the spiral on phones, where only some fit at once. */
const CLIMB = 0.16;
/** Degrees per second when left alone, and per pixel dragged. */
const DRIFT = 6;
const PULL = 0.42;
/** A long lens, matching `perspective` in project-cloud.css. */
const LENS = 1700;
const RAD = Math.PI / 180;

/**
 * A tall spiral of photos spinning around one short line. They start loosely
 * scattered and fall into place as the section arrives. Near photos are clear,
 * far ones fade and soften into the page. Drag sideways to spin it, or up and
 * down with a mouse to tilt it. Runs only on screen; never changes layout.
 */
export function createPhotoCloud(stage: HTMLElement) {
  const spiral = stage.querySelector<HTMLElement>("ul")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const items = Array.from(spiral.children) as HTMLElement[];
  const count = items.length;
  // Fixed, uneven values: the same scatter on every visit.
  const loose = items.map((_, i) => ({
    x: Math.sin(i * 7.3 + 0.8) * 0.52,
    y: Math.sin(i * 4.1 + 2.2) * 0.56,
    z: Math.sin(i * 2.7) * 0.8,
    turn: Math.sin(i * 3.7 + 0.4) * 28,
    blur: "",
  }));
  let w = 0, h = 0, radius = 0, rise = 0;
  // Degrees between neighbours, and how far the photos have climbed, in cards.
  let step = 30, climb = 0, narrow = false;
  let angle = 0, speed = DRIFT, tilt = 0, tiltTo = 0;
  let formed = 0, forming = false;
  let frame = 0, last = 0, seen = false, over = false;
  let target: number | null = null;
  let drag: { id: number; startX: number; startY: number; x: number; y: number; at: number; moved: boolean } | null = null;
  let dragged = false;

  function measure() {
    w = stage.clientWidth;
    h = spiral.clientHeight;
    // A phone gets fewer photos to a turn and more height between them, so
    // neighbours never cover each other. They climb, so each has its turn.
    narrow = w < 720;
    step = narrow ? 48 : 30;
    radius = narrow ? w * 0.42 : Math.min(w * 0.38, 620);
    rise = narrow ? Math.max(84, h * 0.125) : 65;
    if (!narrow) climb = 0;
    paint();
    stage.dataset.ready = "";
  }

  function paint() {
    spiral.style.transform = `rotateX(${tilt.toFixed(2)}deg)`;
    items.forEach((item, i) => {
      const slot = (((i - climb) % count) + count) % count;
      const turn = (angle + slot * step) * RAD;
      const scatter = loose[i];
      const settle = smooth(formed * 1.5 - (i / count) * 0.5);
      const free = 1 - settle;
      const x = Math.sin(turn) * radius;
      const z = Math.cos(turn) * radius;
      const px = x * settle + scatter.x * w * free;
      const py = (slot - (count - 1) / 2) * rise * settle + scatter.y * h * free;
      const pz = z * settle + scatter.z * radius * free;
      // Turn a photo round once we would see its back, so none is mirrored.
      const back = Math.cos(turn) * (LENS - z) - Math.sin(turn) * x < 0;
      const facing = Math.atan2(Math.sin(turn) * (back ? -1 : 1), Math.cos(turn) * (back ? -1 : 1));
      item.style.transform =
        `translate(-50%, -50%) translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, ${pz.toFixed(1)}px) ` +
        `rotateY(${((facing * settle) / RAD).toFixed(2)}deg) rotateZ(${(scatter.turn * free).toFixed(2)}deg)`;
      const depth = pz / radius;
      item.style.setProperty("--fog", ((narrow ? 0.42 : 0.34) - (narrow ? 0.4 : 0.3) * depth).toFixed(3));
      // Far photos go slightly soft. Coarse steps, so it is rarely redrawn.
      const blur = depth < -0.15 ? `blur(${Math.min(1.2, Math.round(-depth * 4) * 0.3).toFixed(1)}px)` : "";
      if (blur !== scatter.blur) item.style.filter = scatter.blur = blur;
    });
  }

  function tick(now: number) {
    frame = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
    last = now;
    if (reduced.matches) formed = 1;
    else if (forming) formed = Math.min(1, formed + dt / 1.9);
    if (formed > 0.55) stage.dataset.formed = "";
    if (!drag?.moved) {
      if (target !== null) {
        angle += (target - angle) * (1 - Math.exp(-dt * 6));
        if (Math.abs(target - angle) < 0.05) target = null;
      } else {
        const cruise = reduced.matches || stage.matches(":has(li a:focus-visible)") ? 0 : over ? DRIFT * 0.2 : DRIFT;
        speed += (cruise - speed) * (1 - Math.exp(-dt * 2.6));
        angle += speed * dt;
        if (narrow && cruise) climb = (climb + CLIMB * dt) % count;
      }
    }
    // Come level again after a drag, so the spiral never leaves a bare patch.
    if (!drag) tiltTo *= Math.exp(-dt * 1.4);
    tilt += (tiltTo - tilt) * (1 - Math.exp(-dt * 7));
    paint();
    wake();
  }

  function wake() {
    const still = reduced.matches && !drag && target === null && formed === 1
      && Math.abs(speed) < 0.05 && Math.abs(tilt) < 0.05;
    if (!frame && seen && !document.hidden && !still) frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    wake();
  }

  function down(event: PointerEvent) {
    dragged = false;
    if (event.button !== 0) return;
    const { clientX: x, clientY: y } = event;
    drag = { id: event.pointerId, startX: x, startY: y, x, y, at: event.timeStamp, moved: false };
    wake();
  }
  function move(event: PointerEvent) {
    over = event.pointerType === "mouse" && !!(event.target as Element).closest?.("li");
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.moved) {
      if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6) return;
      drag.moved = dragged = true;
      target = null;
      stage.setPointerCapture(event.pointerId);
      stage.dataset.dragging = "";
    }
    const turned = (event.clientX - drag.x) * PULL;
    const dt = Math.max(8, event.timeStamp - drag.at) / 1000;
    angle += turned;
    speed = clamp(-420, 420, speed * 0.6 + (turned / dt) * 0.4);
    if (event.pointerType === "mouse") tiltTo = clamp(-14, 14, tiltTo - (event.clientY - drag.y) * 0.09);
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.at = event.timeStamp;
  }
  function up(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    if (event.timeStamp - drag.at > 90) speed = 0;
    drag = null;
    delete stage.dataset.dragging;
    wake();
  }
  const leave = () => { over = false; };
  // A drag that ends on a photo must not open it.
  function click(event: MouseEvent) {
    if (!dragged) return;
    event.preventDefault();
    event.stopPropagation();
    dragged = false;
  }
  const noDrag = (event: DragEvent) => event.preventDefault();
  // Bring a photo reached with the keyboard round to the front.
  function focus(event: FocusEvent) {
    const link = event.target as HTMLElement;
    const i = items.findIndex((item) => item.contains(link));
    if (i < 0 || !link.matches(":focus-visible")) return;
    formed = 1;
    if (narrow) climb = i - (count - 1) / 2;
    const slot = (((i - climb) % count) + count) % count;
    const off = (((-slot * step - angle) % 360) + 540) % 360 - 180;
    target = angle + off;
    wake();
  }

  const resize = new ResizeObserver(measure);
  resize.observe(stage);
  const view = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (entry.intersectionRatio > 0.45) forming = true;
    sync();
  }, { threshold: [0, 0.46] });
  view.observe(stage);
  stage.addEventListener("pointerdown", down);
  stage.addEventListener("pointermove", move);
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  stage.addEventListener("pointerleave", leave);
  stage.addEventListener("click", click, true);
  stage.addEventListener("dragstart", noDrag);
  stage.addEventListener("focusin", focus);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);

  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    view.disconnect();
    stage.removeEventListener("pointerdown", down);
    stage.removeEventListener("pointermove", move);
    stage.removeEventListener("pointerup", up);
    stage.removeEventListener("pointercancel", up);
    stage.removeEventListener("pointerleave", leave);
    stage.removeEventListener("click", click, true);
    stage.removeEventListener("dragstart", noDrag);
    stage.removeEventListener("focusin", focus);
    document.removeEventListener("visibilitychange", sync);
    reduced.removeEventListener("change", sync);
  };
}
