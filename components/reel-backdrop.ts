/**
 * The space behind the reels: a looping clip that plays only while the reels
 * are on screen. Scrolling through the reels pushes slowly into it.
 * `update` takes the same arguments the journey already sends.
 */
export function createReelBackground(layer: HTMLElement) {
  const video = layer.querySelector<HTMLVideoElement>("video")!;
  // Read inside the function: this module is also loaded while the page renders on the server.
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let progress = 0;

  function sync() {
    layer.style.transform = `scale(${(1 + 0.12 * progress).toFixed(4)})`;
    if (visible && !reduced.matches && !document.hidden) {
      if (video.paused) void video.play().catch(() => { /* The poster stays. */ });
    } else {
      video.pause();
    }
  }

  document.addEventListener("visibilitychange", sync);

  return {
    update(value: number, opacity: number, nearby: boolean) {
      // Start loading the clip as the reels approach, not on arrival.
      if (nearby) video.preload = "auto";
      progress = value;
      visible = opacity > 0;
      layer.style.opacity = String(opacity);
      layer.style.visibility = visible ? "visible" : "hidden";
      sync();
    },
    dispose() {
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    },
  };
}
