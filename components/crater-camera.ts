import { reelTour } from "@/lib/reel-tour";
import { axialTilt, homeDistance, type CraterView } from "./moon";

// The crater sits straight above the disc centre, a little below the rim.
// Orbit the camera in the moon's tilted frame instead of tipping the moon.
const angle = 52 * Math.PI / 180;
const homeTangent = Math.sqrt(homeDistance ** 2 - 1);
const east = Math.sin(axialTilt) * Math.sin(angle);
const elevation = Math.atan2(Math.cos(axialTilt) * Math.sin(angle), Math.cos(angle));
const targets = reelTour.map(({ x, y }) => {
  const u = x / 3072;
  const v = y / 1536;
  const latitude = (0.5 - v) * Math.PI;
  const phase = Math.asin(east / Math.cos(latitude));
  return {
    u, v,
    longitude: (0.5 - u) * 2 * Math.PI + phase,
    pitch: elevation - Math.atan2(Math.sin(latitude), Math.cos(latitude) * Math.cos(phase)),
  };
});

export function craterView(index: number, progress: number, mix: number, scale: number): CraterView {
  const from = targets[index];
  const to = targets[Math.min(index + 1, targets.length - 1)];
  const lerp = (a: number, b: number) => a + (b - a) * progress;
  // Advance along the viewing axis on every leg. Keep the same lens while
  // the projected radius grows, and use that radius to anchor the horizon.
  const travel = (index + progress) / (targets.length - 1);
  const distance = homeDistance - 0.85 * travel;
  const tangent = Math.sqrt(distance ** 2 - 1);
  const radial = tangent * Math.sin(angle) / (distance - Math.cos(angle));
  const zoom = 1 + 3.1 * mix * scale;
  const projectedRadius = zoom * homeTangent / tangent;
  const nearStop = Math.max(0, 1 - 6 * Math.min(progress, 1 - progress));
  const focus = nearStop * Math.max(0, 1 - (1 - mix) / 0.06);
  return {
    mix, zoom, distance, projectedRadius, focus,
    pitch: mix * lerp(from.pitch, to.pitch),
    longitude: lerp(from.longitude, to.longitude),
    u: lerp(from.u, to.u),
    v: lerp(from.v, to.v),
    screenY: (1 - radial) * projectedRadius / 2,
  };
}
