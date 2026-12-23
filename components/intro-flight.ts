import * as T from "three";
import {
  atlasUrl,
  createMoonBody,
  createMoonMaterial,
  createMoonTexture,
  homeDistance,
  homeFov,
  moonQuality,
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

type Layer = { count: number; parallax: number; width: number; alpha: number };

// Near stars travel about three times as far as far ones for the same camera move.
const LAYERS: Layer[] = [
  { count: 520, parallax: 0.12, width: 0.9, alpha: 0.5 },
  { count: 260, parallax: 0.24, width: 1.3, alpha: 0.72 },
  { count: 110, parallax: 0.36, width: 1.8, alpha: 0.92 },
];
const STAR_RADIUS = 12;

export type Flight = {
  /** Path distance and elapsed flight time are independently normalised to 0–1. */
  render(u: number, speed: number, longitude: number, dt: number, elapsed: number): void;
  resize(): void;
  /** Hand the galaxy layer back to the homepage. */
  clearSky(): void;
  dispose(): void;
};

export async function createFlight(options: {
  moonCanvas: HTMLCanvasElement;
  starCanvas: HTMLCanvasElement;
  /** The homepage moon, whose box is the final framing. */
  hero: HTMLElement;
  /** The galaxy layer that banks and drifts with the camera. */
  sky: HTMLElement;
  compact: boolean;
}): Promise<Flight> {
  const { moonCanvas, starCanvas, hero, sky, compact } = options;
  const renderer = new T.WebGLRenderer({
    canvas: moonCanvas,
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  const context = starCanvas.getContext("2d");
  if (!context) throw new Error("No 2D canvas");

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

  // Stars on one canvas: each has a fixed direction and a depth layer.
  const layers = LAYERS.map((layer) => {
    const count = compact ? Math.round(layer.count / 2) : layer.count;
    const directions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const z = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - z * z);
      directions.set([r * Math.cos(a), r * Math.sin(a), z], i * 3);
    }
    return {
      ...layer,
      count,
      directions,
      previous: new Float32Array(count * 2).fill(NaN),
    };
  });

  const position = new T.Vector3();
  const star = new T.Vector3();
  // The orbit tracks the moon. Distant stars see only the forward flight,
  // never the return yaw or the framing shift used to land the moon.
  const starCamera = new T.PerspectiveCamera(START_FOV, 1, 0.05, 100);
  const travel = new T.Vector3();
  let width = 1;
  let height = 1;
  let starRatio = 1;
  let finalFov = homeFov;
  let shiftX = 0;
  let shiftY = 0;
  let heroRadius = 1;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.5 : 2));
    renderer.setSize(width, height, false);
    starRatio = Math.min(window.devicePixelRatio, compact ? 1.5 : 2);
    starCanvas.width = Math.round(width * starRatio);
    starCanvas.height = Math.round(height * starRatio);
    context!.setTransform(starRatio, 0, 0, starRatio, 0, 0);
    camera.aspect = width / height;
    starCamera.aspect = camera.aspect;
    starCamera.updateProjectionMatrix();
    // Match the hero's focal length so the last frame is the hero frame.
    const box = hero.getBoundingClientRect();
    heroRadius = box.width / 2;
    const focal = box.width / 2 / Math.tan(T.MathUtils.degToRad(homeFov / 2));
    finalFov = T.MathUtils.radToDeg(2 * Math.atan(height / 2 / focal));
    shiftX = box.left + box.width / 2 - width / 2;
    shiftY = box.top + box.height / 2 - height / 2;
    layers.forEach((layer) => layer.previous.fill(NaN));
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

  function drawStars(u: number, speed: number, dt: number) {
    const ctx = context!;
    ctx.clearRect(0, 0, width, height);
    const visible = smooth(0, 0.12, u) * (1 - smooth(0.82, 0.98, u));
    if (visible <= 0) return;
    // Streak length: how far a star travels during a short virtual shutter.
    const shutter = (1 + 1.5 * speed * speed) / 60;
    // Move continuously left and down into the Ember sky's drift. The small
    // forward component spreads the nearer stars during the approach.
    travel.set(8 * u, 6 * u, -5 * u);
    ctx.lineCap = "round";
    ctx.strokeStyle = "#edf7ff";
    for (const layer of layers) {
      const { directions, previous, parallax } = layer;
      ctx.globalAlpha = layer.alpha * visible;
      ctx.lineWidth = layer.width;
      ctx.beginPath();
      for (let i = 0; i < layer.count; i++) {
        // Stars follow the camera except for their layer's share of its travel.
        star
          .set(directions[i * 3], directions[i * 3 + 1], directions[i * 3 + 2])
          .multiplyScalar(STAR_RADIUS)
          .addScaledVector(travel, -parallax)
          .project(starCamera);
        const px = previous[i * 2];
        const py = previous[i * 2 + 1];
        if (star.z > 1 || star.z < -1 || Math.abs(star.x) > 1.1 || Math.abs(star.y) > 1.1) {
          previous[i * 2] = NaN;
          continue;
        }
        const x = (star.x + 1) * 0.5 * width;
        const y = (1 - star.y) * 0.5 * height;
        previous[i * 2] = x;
        previous[i * 2 + 1] = y;
        let tx = x;
        let ty = y;
        if (!Number.isNaN(px) && dt > 0) {
          const scale = Math.min(shutter / dt, 6);
          tx = x - (x - px) * scale;
          ty = y - (y - py) * scale;
        }
        // Keep the same round cap as the trail shrinks to a point.
        ctx.moveTo(tx, ty);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function moveSky(u: number) {
    // Progress already eases to zero velocity. Approach the resting transform
    // from one side and let the underlying 80-second descent run continuously.
    const remaining = 1 - u;
    const x = Math.min(width * 0.055, 64) * remaining;
    sky.style.transform = `translate3d(${x}px, 0, 0)`;
  }

  function render(u: number, speed: number, longitude: number, dt: number, elapsed: number) {
    pose(u, elapsed);
    body.mesh.rotation.y = longitude;
    renderer.render(scene, camera);
    drawStars(u, speed, dt);
    moveSky(u);
  }

  resize();
  // Upload the texture, compile the shader and draw the first frame now, so
  // the zoom never starts while the GPU is still busy.
  renderer.initTexture(map);
  renderer.compile(scene, camera);
  render(0, 0, 0, 0, 0);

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
      starCanvas.width = starCanvas.height = 0;
    },
  };
}
