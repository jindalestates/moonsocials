import { reelTour } from "@/lib/reel-tour";
import { axialTilt, homeDistance, type CraterView } from "./moon";

const homeTangent = Math.sqrt(homeDistance ** 2 - 1);

export function craterView(
  index: number, progress: number, mix: number,
  frame: { radius: number; inset: number; offsetX: number; headroom: number },
): CraterView {
  const { radius, inset, offsetX, headroom } = frame;
  const from = reelTour[index];
  const to = reelTour[Math.min(index + 1, reelTour.length - 1)];
  const lerp = (a: number, b: number) => a + (b - a) * progress;
  const u = lerp(from.x, to.x) / 3072;
  const v = lerp(from.y, to.y) / 1536;
  const latitude = (0.5 - v) * Math.PI;

  // Stay close above the ridge so the passing terrain fills the foreground.
  const ridge = Math.sin(Math.PI * progress) ** 2;
  const travel = (index + progress) / (reelTour.length - 1);
  const distance = homeDistance - mix * (0.64 + 0.36 * travel - 0.12 * ridge);
  const tangent = Math.sqrt(distance ** 2 - 1);
  const projectedRadius = Math.pow(radius * (1 - 0.055 * ridge), mix);
  const zoom = projectedRadius * tangent / homeTangent;

  // Solve the sightline from the desired depth below the horizon. This keeps
  // the crater centred as the camera moves in the moon's tilted frame.
  const radial = 1 - inset / radius;
  const angle = Math.atan2(tangent, radial)
    - Math.atan2(tangent * Math.sqrt(1 - radial * radial), radial * distance);
  const east = Math.sin(axialTilt) * Math.sin(angle);
  const phase = Math.asin(east / Math.cos(latitude));
  const elevation = Math.atan2(Math.cos(axialTilt) * Math.sin(angle), Math.cos(angle));
  const pitch = elevation - Math.atan2(Math.sin(latitude), Math.cos(latitude) * Math.cos(phase));
  return {
    mix, zoom, distance, projectedRadius, focus: mix * (1 - ridge),
    offsetX: offsetX * mix,
    margin: headroom * mix,
    pitch: mix * pitch,
    longitude: (0.5 - u) * 2 * Math.PI + phase,
    u, v,
    screenY: (1 - radial) * projectedRadius / 2,
  };
}
