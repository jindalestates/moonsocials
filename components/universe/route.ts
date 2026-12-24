import { CatmullRomCurve3, MathUtils, PerspectiveCamera, Vector3 } from "three";

// One continuous route. The first span is the departure from Services,
// followed by the six stops in the phone. Distances are in scene units.
function spline(...knots: [number, number, number][]) {
  return new CatmullRomCurve3(knots.map(p => new Vector3(...p)), false, "centripetal");
}

const route = spline(
  [0, 0, 0], [3, 1.5, -22], [-2, -0.75, -44], [-6, 1, -66],
  [1, 4, -88], [7, 1, -110], [2, 0, -132],
);
export const legs = route.points.length - 1;
const sightline = spline(
  [2, 1, -24], [1, 1.3, -46], [-5, -0.4, -68], [-3, 1.4, -90],
  [4, 4.6, -112], [6, -0.4, -134], [1, 0, -156],
);
// Roll in degrees, vertical lens angle, distance along the flight.
const lens = spline(
  [0, 50, 0], [-1.8, 48, 22], [2.4, 53, 44], [1, 51, 66],
  [-2.2, 48, 88], [1.65, 52, 110], [0, 47, 132],
);
const target = new Vector3();
const optics = new Vector3();

// Keep some foreground matter close to each turn, even where the camera
// wanders well away from the central axis of the starfield.
export function sampleRoute(progress: number, point: Vector3) {
  return route.getPointAt(progress, point);
}

export function pose(camera: PerspectiveCamera, progress: number, speed = 0) {
  sampleRoute(progress, camera.position);
  sightline.getPointAt(progress, target);
  lens.getPointAt(progress, optics);
  const portrait = MathUtils.smoothstep(1.45 - camera.aspect, 0, 0.65);
  camera.lookAt(target);
  camera.rotateZ(MathUtils.degToRad(optics.x * (1 - portrait * 0.55)));
  camera.fov = optics.y + 3 * portrait + speed * (2.4 - portrait);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

export type Placement = {
  stop: number;
  depth: number;
  // Centre in viewport fractions and radius in viewport heights. Each object
  // is placed ONCE at resize. The camera flies past it in world space.
  wide: [number, number, number];
  tall: [number, number, number];
  tilt: number;
  angle: number;
};

export const spirals = [
  {
    map: "silver", arms: 2, pitch: 3.65, phase: 2.4,
    core: [1, 0.84, 0.73], stars: [0.44, 0.57, 0.92], gas: [0.96, 0.38, 0.67],
    stop: 1, depth: 26, wide: [0.475, 0.68, 0.82], tall: [0.23, 0.88, 0.45],
    tilt: 61, angle: 24,
  },
  {
    map: "rose", arms: 3, pitch: -2.8, phase: 9.5,
    core: [1, 0.76, 0.54], stars: [0.82, 0.39, 0.57], gas: [1, 0.6, 0.34],
    stop: 4, depth: 24, wide: [0.49, 0.69, 0.71], tall: [0.77, 0.87, 0.42],
    tilt: -51, angle: -29,
  },
  {
    map: "pearl", arms: 2, pitch: -4.3, phase: 5.8,
    core: [0.99, 0.89, 0.77], stars: [0.51, 0.64, 0.84], gas: [0.93, 0.59, 0.77],
    stop: 6, depth: 42, wide: [0.48, 0.66, 0.48], tall: [0.34, 0.886, 0.33],
    tilt: 57, angle: 30,
  },
] satisfies (Placement & {
  map: string; arms: number; pitch: number; phase: number;
  core: number[]; stars: number[]; gas: number[];
})[];

export const planet: Placement = {
  stop: 3, depth: 13, wide: [0.37, 1.23, 0.55], tall: [0.93, 1.16, 0.48],
  tilt: 0, angle: -18,
};

// Each entry is a section of gas at a different depth along the route.
// Camera motion separates the glowing ridges from intervening dark dust.
export const clouds: (Placement & { tint: number; intensity: number })[] = [
  { stop: 1, depth: 37, wide: [0.86, 0.47, 0.75], tall: [1, 0.65, 0.6], tilt: 18, angle: 57, tint: 0x615486, intensity: 0.51 },
  { stop: 2, depth: 22, wide: [0.4, 0.91, 0.95], tall: [0.19, 0.87, 0.63], tilt: 31, angle: 11, tint: 0x685880, intensity: 0.74 },
  { stop: 2, depth: 12, wide: [0.81, 0.64, 0.85], tall: [0.84, 0.68, 0.53], tilt: -29, angle: 142, tint: 0x637daa, intensity: 0.87 },
  { stop: 2, depth: 7, wide: [0.12, 0.85, 0.64], tall: [0.05, 0.58, 0.38], tilt: 12, angle: 53, tint: 0x774a77, intensity: 0.68 },
  { stop: 3, depth: 21, wide: [0.18, 0.17, 0.78], tall: [0.87, 0.43, 0.71], tilt: -7, angle: -29, tint: 0x554566, intensity: 0.38 },
  { stop: 4, depth: 28, wide: [0.86, 0.68, 0.73], tall: [0.75, 0.8, 0.52], tilt: -11, angle: 105, tint: 0x934163, intensity: 0.55 },
  { stop: 5, depth: 31, wide: [0.36, 0.72, 1.18], tall: [0.36, 0.76, 0.85], tilt: 22, angle: -158, tint: 0x53428c, intensity: 0.76 },
  { stop: 5, depth: 19, wide: [0.84, 0.53, 0.89], tall: [0.98, 0.47, 0.52], tilt: 24, angle: -110, tint: 0x8f517d, intensity: 0.91 },
  { stop: 5, depth: 12, wide: [0.28, 0.92, 0.79], tall: [0.23, 0.83, 0.64], tilt: -14, angle: 15, tint: 0xba6375, intensity: 0.94 },
  { stop: 5, depth: 7, wide: [0.68, 0.78, 0.76], tall: [0.04, 0.59, 0.44], tilt: -33, angle: -22, tint: 0x684491, intensity: 0.64 },
  { stop: 6, depth: 33, wide: [0.16, 0.95, 0.89], tall: [0.19, 0.98, 0.67], tilt: 26, angle: -18, tint: 0x5a4878, intensity: 0.61 },
  { stop: 6, depth: 18, wide: [0.89, 0.22, 0.72], tall: [0.96, 0.58, 0.61], tilt: -17, angle: 75, tint: 0x405f7d, intensity: 0.48 },
];

export const quality = {
  high: { arm: 26000, sky: 10200, field: 4800, motes: 1400, pixels: 3200000, dpr: 1.6, idle: 24 },
  medium: { arm: 14000, sky: 7000, field: 3200, motes: 850, pixels: 1800000, dpr: 1.35, idle: 18 },
  low: { arm: 5600, sky: 4500, field: 1600, motes: 400, pixels: 860000, dpr: 1, idle: 10 },
};
