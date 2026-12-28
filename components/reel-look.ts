
/**
 * The reel stage answers the mouse. The phone turns towards the cursor, the
 * copy and gallery float at their own depth. Scrolling tips the phone into the move, by how fast it travels.
 * One eased loop drives it all, and sleeps once everything has settled.
 */
export function createReelLook(work: HTMLElement) {
  const stage = work.querySelector<HTMLElement>(".reel-stage")!;
  const mouse = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  let targetX = 0, targetY = 0, x = 0, y = 0, lean = 0;
  let scroll = window.scrollY, last = 0, frame = 0;

  const onStage = () => work.style.getPropertyValue("--stage-visibility") === "visible";

  function tick(now: number) {
    frame = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
    last = now;
    const travelled = window.scrollY - scroll;
    scroll = window.scrollY;
    if (!mouse.matches || !onStage()) {
      last = 0;
      return;
    }
    // Screens per second, capped: about 1 on a normal page of the reel.
    const speed = Math.max(-1, Math.min(1, travelled / window.innerHeight / dt / 1.6));
    const follow = 1 - Math.exp(-dt * 6);
    x += (targetX - x) * follow;
    y += (targetY - y) * follow;
    lean += (speed - lean) * (1 - Math.exp(-dt * 9));
    stage.style.setProperty("--look-x", x.toFixed(4));
    stage.style.setProperty("--look-y", y.toFixed(4));
    stage.style.setProperty("--lean", lean.toFixed(4));
    const settled = Math.abs(targetX - x) + Math.abs(targetY - y) + Math.abs(lean) < 0.004;
    if (settled) last = 0;
    else wake();
  }

  function wake() {
    if (!frame && mouse.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function move(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    targetX = (event.clientX / window.innerWidth) * 2 - 1;
    targetY = (event.clientY / window.innerHeight) * 2 - 1;
    if (onStage()) wake();
  }
  function rest() {
    targetX = targetY = 0;
    wake();
  }
  function reset() {
    if (mouse.matches) return;
    for (const name of ["--look-x", "--look-y", "--lean"]) stage.style.removeProperty(name);
    x = y = lean = 0;
  }

  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("scroll", wake, { passive: true });
  document.documentElement.addEventListener("pointerleave", rest);
  mouse.addEventListener("change", reset);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("scroll", wake);
    document.documentElement.removeEventListener("pointerleave", rest);
    mouse.removeEventListener("change", reset);
  };
}
