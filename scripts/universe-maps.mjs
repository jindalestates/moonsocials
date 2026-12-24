// Rebuild with node scripts/universe-maps.mjs. These are material maps for
// the curved discs and dust volumes, independent of the camera and palette.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const dir = "public/bg/universe";
await mkdir(dir, { recursive: true });
let seed = 354713;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const lattice = Float32Array.from({ length: 512 * 512 }, () => 2 * random() - 1);
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  const x0 = i & 511, x1 = (i + 1) & 511;
  const y0 = (j & 511) * 512, y1 = ((j + 1) & 511) * 512;
  const u = cubic(x - i), v = cubic(y - j);
  const a = lattice[y0 + x0] * (1 - u) + lattice[y0 + x1] * u;
  const b = lattice[y1 + x0] * (1 - u) + lattice[y1 + x1] * u;
  return a * (1 - v) + b * v;
}
function clouds(x, y, octaves) {
  let value = 0, weight = 0.58;
  for (let i = 0; i < octaves; i++) {
    value += weight * noise(x, y);
    const old = x;
    x = 1.69 * x - 1.21 * y + 34.6;
    y = 1.21 * old + 1.69 * y + 71.3;
    weight *= 0.66;
  }
  return value;
}
const clamp = x => Math.max(0, Math.min(1, x));
const cubic = x => x * x * (3 - 2 * x);
const gauss = x => Math.exp(-x * x);
const byte = x => Math.round(255 * clamp(x));

async function bake(name, size, sample) {
  const data = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const pixel = 3 * (y * size + x);
      const [r, g, b] = sample((x + 0.5) * 2 / size - 1, 1 - (y + 0.5) * 2 / size);
      data[pixel] = byte(r);
      data[pixel + 1] = byte(g);
      data[pixel + 2] = byte(b);
    }
  }
  const raw = { width: size, height: size, channels: 3 };
  const file = await sharp(data, { raw }).webp({ quality: 92, smartSubsample: true })
    .toFile(`${dir}/${name}.webp`);
  const compact = await sharp(data, { raw })
    .resize(name === "cloud" || name === "pearl" ? 768 : 1024)
    .webp({ quality: 89, smartSubsample: true })
    .toFile(`${dir}/${name}-small.webp`);
  console.log(name, file.size, compact.size);
}

// Old stars, young star-forming arms and compact emission regions occupy
// separate channels. Warp the dust and the stars on different length scales.
function disc(arms, pitch, phase) {
  return (x, y) => {
    const r = Math.hypot(x, y);
    if (r >= 1) return [0, 0, 0];
    const a = Math.atan2(y, x);
    const weave = clouds(5 * x + phase, 5 * y, 7);
    const s = a + pitch * Math.log(1 + 8 * r) + phase;
    const w = s + 0.12 * Math.sin(3 * a + r * 9) + weave * 0.25;
    const theta = arms * w + 0.48 * Math.sin(a + 3 * r);
    const u = r * Math.cos(w), v = r * Math.sin(w);
    const x1 = 12 * u + phase, y1 = 12 * v;
    const gas = clouds(x1, y1, 7);
    const dust = clouds(x1 * 2 + 0.7 * gas, y1 * 2 + weave * 0.62, 6);
    const grit = clouds(x * 115, y * 115, 4);
    const fine = (random() - 0.5) * 0.34;
    const width = 1.8 + 1.3 * Math.sin(a + phase - r * 6);
    const crest = Math.cos(theta + 0.35 * gas);
    const arm = Math.exp((crest - 1) * width);
    const branch = Math.pow(0.5 + 0.5 * Math.cos(theta * 2 + 1.7 + 2.4 * gas), 4);
    const lane = Math.sin(theta - 0.5 + gas * 0.9 + dust * 0.65);
    const shadow = clamp((gauss(lane * 4) * 0.59 + 0.78 * dust + 0.35 * weave) * cubic(clamp(r * 14)));
    const edge = cubic(clamp((1 - r - weave * 0.12) * 3.2));
    const veil = edge * (1 - 0.87 * shadow) * (1 + fine + 0.32 * grit);
    const bulge = 0.78 * gauss(r * 8) + 0.49 * gauss(r * 24) + 0.12 * gauss(r * 3);
    const body = gauss(r * 1.55) * (0.16 + arm + 0.39 * branch);
    const stars = body * clamp(0.48 + 0.63 * gas - 0.38 * weave + 0.4 * grit);
    const knots = Math.max(0, grit + 0.57 * gas + 0.21 * dust - 0.33);
    return [
      (bulge + body * 0.19) * veil,
      (0.06 * gauss(r * 1.7) + 0.85 * stars) * veil * cubic(clamp(r * 7)),
      3 * knots ** 2 * body * edge * cubic(clamp(r * 6)),
    ];
  };
}

// Density, ionisation fronts and extinction for the gas clouds. Edge fade
// is applied in the shader so the same detail can shade the planet.
await bake("cloud", 1280, (x, y) => {
  const a = clouds(3.1 * x + 6, 2.9 * y + 8, 8);
  const b = clouds(3 * y + 15, 3 * x + 4, 7);
  const u = x * 3 + b * 0.56, v = y * 3 + a * 0.58;
  const gas = clouds(u, v, 9);
  const grain = clouds(24 * u + a, 24 * v, 6);
  const folded = clouds(u * 1.7 + 0.45 * gas, v * 2.2 - 4, 8);
  const edge = gauss((gas - folded * 0.34 + 0.12) * 7.5);
  const filament = gauss((gas * 1.4 + b - 0.05 + 0.28 * grain) * 15);
  const extinction = clamp(0.29 - gas * 0.85 + 0.58 * folded - 0.14 * grain);
  const density = clamp(0.4 + 0.48 * gas + 0.28 * a - 0.35 * b + 0.11 * grain);
  return [density, (0.64 * edge + 0.33 * filament) * (0.7 + grain * 0.6), extinction];
});
await bake("silver", 1792, disc(2, 3.65, 2.4));
await bake("rose", 1536, disc(3, -2.8, 9.5));
await bake("pearl", 1536, disc(2, -4.3, 5.8));
