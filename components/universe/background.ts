import type { createUniverse } from "./scene";

// ScrollTrigger owns the playhead. Only faint sky activity runs on an idle
// timer, which stops completely above Work and in background tabs.
export function createReelBackground(layer: HTMLElement) {
  const canvas = layer.querySelector("canvas")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let flight: ReturnType<typeof createUniverse> = null;
  let disposed = false, loading = false, live = false, visible = false;
  let progress = 0, timer = 0, frame = 0;

  function sleep() {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
  }

  function draw() {
    sleep();
    if (!flight || !live || !visible || document.hidden || reduced.matches) return;
    flight.render(progress, performance.now());
    if (layer.dataset.quality !== flight.tier) layer.dataset.quality = flight.tier;
    timer = window.setTimeout(() => { frame = requestAnimationFrame(draw); }, 1000 / flight.idle);
  }

  function fallback() {
    sleep();
    live = false;
    delete layer.dataset.quality;
    flight?.dispose();
    flight = null;
  }

  async function load() {
    loading = true;
    try {
      const { createUniverse } = await import("./scene");
      if (disposed) return;
      flight = createUniverse(canvas);
      if (!flight) return;
      await flight.ready;
      if (disposed || !flight) return;
      live = true;
      draw();
    } catch {
      // Keep the still preview if WebGL or a texture is unavailable.
      // Content and reel paging never wait for the scene.
      fallback();
    }
  }

  const resize = new ResizeObserver(() => {
    flight?.resize();
    draw();
  });
  resize.observe(layer);
  canvas.addEventListener("webglcontextlost", fallback);
  document.addEventListener("visibilitychange", draw);
  return {
    update(value: number, opacity: number, nearby: boolean) {
      progress = value;
      visible = opacity > 0;
      layer.style.opacity = String(opacity);
      layer.style.visibility = visible ? "visible" : "hidden";
      if (!loading && nearby && !reduced.matches) void load();
      if (reduced.matches) delete layer.dataset.quality;
      draw();
    },
    dispose() {
      disposed = true;
      resize.disconnect();
      canvas.removeEventListener("webglcontextlost", fallback);
      document.removeEventListener("visibilitychange", draw);
      fallback();
    },
  };
}
