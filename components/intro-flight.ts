import * as T from "three";
import {
  atlasUrl,
  createMoonBody,
  createMoonMaterial,
  createMoonTexture,
  homeDistance,
  homeFov,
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
  /** Draw the frame for path progress `u` (0–1) at normalised speed (0–1). */
  render(u: number, speed: number, longitude: number, dt: number): void;
  resize(): void;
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
  const material = createMoonMaterial(map, atlas.naturalWidth, atlas.naturalHeight);
  const body = createMoonBody(material);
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
  const forward = new T.Vector3();
  let width = 1;
  let height = 1;
  let starRatio = 1;
  let finalFov = homeFov;
  let shiftX = 0;
  let shiftY = 0;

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
    // Match the hero's focal length so the last frame is the hero frame.
    const box = hero.getBoundingClientRect();
    const focal = box.width / 2 / Math.tan(T.MathUtils.degToRad(homeFov / 2));
    finalFov = T.MathUtils.radToDeg(2 * Math.atan(height / 2 / focal));
    shiftX = box.left + box.width / 2 - width / 2;
    shiftY = box.top + box.height / 2 - height / 2;
    layers.forEach((layer) => layer.previous.fill(NaN));
  }

  /** Camera pose for path progress u; position, target and FOV share u. */
  function pose(u: number) {
    path.getPointAt(u, position);
    camera.position.copy(position);
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    // Bank into the turn, then level out before the homepage appears.
    const bankPhase = Math.min(1, Math.max(0, (u - 0.12) / 0.72));
    const roll = BANK * Math.sin(Math.PI * bankPhase) ** 2;
    camera.rotateZ(T.MathUtils.degToRad(roll));
    camera.fov = T.MathUtils.lerp(START_FOV, finalFov, smooth(0.15, 1, u));
    // Keep the moon centred, then glide it onto the hero position.
    const landing = smooth(0.7, 1, u);
    camera.setViewOffset(width, height, -shiftX * landing, -shiftY * landing, width, height);
    return roll;
  }

  function drawStars(u: number, speed: number, dt: number) {
    const ctx = context!;
    ctx.clearRect(0, 0, width, height);
    const visible = smooth(0, 0.12, u) * (1 - smooth(0.82, 0.98, u));
    if (visible <= 0) return;
    // Streak length: how far a star travels during a short virtual shutter.
    const shutter = (1 / 60) * (1 + 5 * speed * speed);
    ctx.lineCap = "round";
    ctx.strokeStyle = "#edf7ff";
    ctx.fillStyle = "#edf7ff";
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
          .addScaledVector(position, 1 - parallax)
          .project(camera);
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
          const length = Math.hypot(x - tx, y - ty);
          if (length > 160) {
            tx = x - ((x - tx) / length) * 160;
            ty = y - ((y - ty) / length) * 160;
          }
        }
        if (Math.abs(x - tx) + Math.abs(y - ty) < 1) {
          ctx.rect(x - layer.width / 2, y - layer.width / 2, layer.width, layer.width);
        } else {
          ctx.moveTo(tx, ty);
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function moveSky(roll: number, u: number) {
    // The galaxy is the farthest layer: it drifts a little with the camera's
    // heading and banks with it. Rotating about the bottom-left corner keeps
    // the existing overscan covering every edge.
    forward.copy(position).multiplyScalar(-1).normalize();
    const yaw = Math.atan2(forward.x, -forward.z);
    const pitch = Math.asin(T.MathUtils.clamp(forward.y, -1, 1));
    const focal = height / 2 / Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const settle = 1 - smooth(0.85, 1, u);
    const x = T.MathUtils.clamp(-yaw * focal * 0.12, -60, 60) * settle;
    const y = T.MathUtils.clamp(pitch * focal * 0.05, -8, 8) * settle;
    sky.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${(roll * 0.8).toFixed(3)}deg)`;
  }

  function render(u: number, speed: number, longitude: number, dt: number) {
    const roll = pose(u);
    body.mesh.rotation.y = longitude;
    renderer.render(scene, camera);
    drawStars(u, speed, dt);
    moveSky(roll, u);
  }

  resize();
  // Upload the texture, compile the shader and draw the first frame now, so
  // the zoom never starts while the GPU is still busy.
  renderer.initTexture(map);
  renderer.compile(scene, camera);
  render(0, 0, 0, 0);
  sky.style.transformOrigin = "0 100%";

  return {
    render,
    resize,
    dispose() {
      sky.style.removeProperty("transform");
      sky.style.removeProperty("transform-origin");
      body.mesh.geometry.dispose();
      material.dispose();
      map.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      starCanvas.width = starCanvas.height = 0;
    },
  };
}
