import * as T from "three";
import {
  atlasUrl,
  createMoonBody,
  createMoonMaterial,
  createMoonTexture,
  homeDistance,
  homeFov,
  moonQuality,
  moonRenderer,
} from "./moon";

/**
 * The intro camera move, rendered on its own full-screen canvas:
 * gentle drift right → sweeping upward curve → partial orbit around the
 * moon → faster approach → soft landing on the homepage camera.
 *
 * Positions are in lunar radii with the moon at the origin. The last point
 * is the homepage camera, so the final frame matches the hero exactly.
 */
const path = new T.CatmullRomCurve3(
  [
    new T.Vector3(-3.4, -1.4, 24),
    new T.Vector3(-1.2, -1.0, 19),
    new T.Vector3(2.2, 0.6, 13),
    new T.Vector3(4.4, 2.1, 7.6),
    new T.Vector3(3.4, 1.5, 4.9),
    new T.Vector3(1.1, 0.42, 3.95),
    new T.Vector3(0, 0, homeDistance),
  ],
  false,
  "centripetal",
);

const START_FOV = 42;
/** Peak camera roll into the turn, in degrees. */
const BANK = 3.5;

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export type Flight = {
  /** Path distance and elapsed flight time are independently normalised to 0–1. */
  render(u: number, longitude: number, elapsed: number): void;
  resize(): void;
  /** Hand the galaxy layer back to the homepage. */
  clearSky(): void;
  dispose(): void;
};

export async function createFlight(options: {
  moonCanvas: HTMLCanvasElement;
  /** The homepage moon, whose box is the final framing. */
  hero: HTMLElement;
  /** The galaxy layer that banks and drifts with the camera. */
  sky: HTMLElement;
}): Promise<Flight> {
  const { moonCanvas, hero, sky } = options;
  const renderer = moonRenderer(moonCanvas, "high-performance");
  renderer.setClearColor(0x000000, 0);
  const atlas = new Image();
  atlas.decoding = "async";
  atlas.src = atlasUrl;
  await atlas.decode();

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(START_FOV, 1, 0.05, 100);
  const map = createMoonTexture(atlas);
  const { lightweight } = moonQuality(renderer);
  const material = createMoonMaterial(map, atlas.naturalWidth, atlas.naturalHeight, lightweight);
  const body = createMoonBody(material, lightweight);
  scene.add(body.axis);

  const position = new T.Vector3();
  let width = 1;
  let height = 1;
  let finalFov = homeFov;
  let shiftX = 0;
  let shiftY = 0;
  let heroRadius = 1;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Match the hero's focal length so the last frame is the hero frame.
    const box = hero.getBoundingClientRect();
    heroRadius = box.width / 2;
    const focal = box.width / 2 / Math.tan(T.MathUtils.degToRad(homeFov / 2));
    finalFov = T.MathUtils.radToDeg(2 * Math.atan(height / 2 / focal));
    shiftX = box.left + box.width / 2 - width / 2;
    shiftY = box.top + box.height / 2 - height / 2;
  }

  function pose(u: number, elapsed: number) {
    path.getPointAt(u, position);
    camera.position.copy(position);
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    // Bank into the turn, then level out before the homepage appears.
    const bankPhase = Math.min(1, Math.max(0, (u - 0.12) / 0.72));
    const roll = BANK * Math.sin(Math.PI * bankPhase) ** 2;
    camera.rotateZ(T.MathUtils.degToRad(roll));
    camera.fov = T.MathUtils.lerp(START_FOV, finalFov, smooth(0.15, 1, u));
    // Pan on the flight clock so peak orbital speed can't rush the framing.
    const landing = smooth(0.28, 1, elapsed);
    let x = shiftX * landing;
    if (shiftX > width / 2) {
      // On tall screens only move beyond the edge as the visible disc grows.
      const focal = height / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)));
      const radius = focal / Math.sqrt(position.lengthSq() - 1);
      x = width / 2 * landing + (shiftX - width / 2) * (radius / heroRadius);
    }
    camera.setViewOffset(width, height, -x, -shiftY * landing, width, height);
  }

  function moveSky(u: number) {
    // This is the homepage's own sky, seen from further off: it grows to its
    // resting size as the camera flies in, so nothing changes on arrival.
    // Progress already eases to zero velocity. Approach the resting transform
    // from one side and let the underlying 80-second descent run continuously.
    const remaining = 1 - u;
    const x = Math.min(width * 0.055, 64) * remaining;
    sky.style.transform = `translate3d(${x}px, 0, 0) scale(${1 - 0.26 * remaining})`;
  }

  function render(u: number, longitude: number, elapsed: number) {
    pose(u, elapsed);
    body.mesh.rotation.y = longitude;
    renderer.render(scene, camera);
    moveSky(u);
  }

  resize();
  // Upload the texture, compile the shader and draw the first frame now, so
  // the zoom never starts while the GPU is still busy.
  renderer.initTexture(map);
  renderer.compile(scene, camera);
  render(0, 0, 0);

  function clearSky() {
    sky.style.removeProperty("transform");
  }

  return {
    clearSky,
    render,
    resize,
    dispose() {
      // The homepage may already own the pointer parallax by idle cleanup.
      body.mesh.geometry.dispose();
      material.dispose();
      map.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
