// Run with Node 24+ and the same NASA/GSFC LOLA elevation grid as moon-hd.mjs.
// Bake light and cast shadows once, so close-ups need just one texture read.
import sharp from "sharp";
import { reelTour } from "../lib/reel-tour.ts";

sharp.cache(false);
sharp.concurrency(2);
const density = 6;
const width = 768 * density, height = 1024 * density;
const bytes = await sharp("qa-output/ldem_64_uint.tif").pipelineColourspace("grey16")
  .extract({ left: 0, top: 0, width: 5760, height: 7680 })
  .resize(width, height).toColourspace("grey16").raw({ depth: "ushort" }).toBuffer();
const grid = new Uint16Array(bytes.buffer, bytes.byteOffset, width * height);
const light = Buffer.alloc(grid.length);
const heightMap = Buffer.alloc(grid.length);
const row = new Float32Array(width);
const metres = 1737400 * Math.PI / (1536 * density);
const clamp = t => Math.min(1, Math.max(0, t));
const peaks = reelTour.map(({ x, y }, index) => ({
  x: x * density, y: y * density, east: Math.sin(Math.PI * y / 1536),
  radius: [40, 37, 39, 35, 36, 34][index] * density,
}));

for (let y = 0; y < height; y++) {
  const spacing = metres * Math.max(0.12, Math.sin(Math.PI * y / height));
  for (let x = 0; x < width; x++) row[x] = grid[y * width + x] / 2;
  // Sculpt a terraced impact bowl at each landing, retaining small ridges
  // from the elevation scan. Vary the lip along the circumference.
  for (const peak of peaks) {
    const dy = (y - peak.y) / peak.radius;
    if (Math.abs(dy) > 1.48) continue;
    const extent = Math.ceil(peak.radius * 1.48 / peak.east);
    for (let x = peak.x - extent; x <= peak.x + extent; x++) {
      const dx = (x - peak.x) * peak.east / peak.radius;
      const a = Math.atan2(dy, dx) + peak.x;
      const r = Math.hypot(dx, dy) + 0.021 * Math.sin(5*a) + 0.012 * Math.sin(13*a)
        + 0.007 * Math.sin(29*a) + 0.004 * Math.sin(71*a);
      const wall = clamp((r - 0.48) / 0.51);
      const bowl = 1 - wall * wall * (3 - 2 * wall);
      const lip = Math.exp(-Math.pow((r - 1) / 0.142, 2));
      // Fracture the wall with real high-frequency relief sampled from a
      // second part of the scan. Avoid regular radial stripes at low angles.
      // Centre the sample window per basin so no wall crosses an atlas seam.
      const i = (peak.y + 2 * (y - peak.y)) * width + peak.x + 2 * (x - peak.x);
      const rubble = (2 * grid[i] - grid[i - 6] - grid[i + 6]) / 4;
      const terraces = Math.sin(57 * r + 2 * Math.sin(19 * a) + Math.sin(27 * a));
      row[x] += metres * peak.radius * (0.019 * lip - 0.12 * bowl
        + 0.005 * terraces * wall * (1 - wall)) + rubble * (wall * (1 - wall) * 2 + lip * 0.4);
    }
  }
  // Trace three grazing rays from the right. Their different elevations
  // soften the terminator and leave the far interior in deep shadow.
  let low = -Infinity, middle = -Infinity, high = -Infinity;
  for (let x = width - 2; x >= 1; x--) {
    const z = row[x];
    // One byte spans -24 km to +8 km around the lunar reference sphere.
    heightMap[y * width + x] = Math.round(255 * clamp((z - 16384 + 24000) / 32000));
    const slope = (row[x-1] - row[x+1]) / (2 * spacing);
    const penumbra = (clamp((z - low) / 40) + 2 * clamp((z - middle) / 40) + clamp((z - high) / 40)) / 4;
    const diffuse = clamp((slope + 0.108) * 2.2);
    const bounce = clamp(0.5 + slope * 1.7);
    light[y * width + x] = Math.round(255 * (0.07 * bounce + 0.93 * diffuse * penumbra));
    low = Math.max(z, low) - spacing * 0.083;
    middle = Math.max(z, middle) - spacing * 0.108;
    high = Math.max(z, high) - spacing * 0.137;
  }
}
const raw = { width, height, channels: 1 };
await sharp(heightMap, { raw }).resize(1536).webp({ quality: 96 }).toFile("public/bg/crater-height.webp");
const strip = sharp(light, { raw });
await strip.clone().resize(768).webp({ quality: 78 }).toFile("public/bg/crater-preview.webp");
await strip.clone().webp({ quality: 88 }).toFile("public/bg/crater-light-hd.webp");
await strip.resize(3072).webp({ quality: 88 }).toFile("public/bg/crater-light.webp");
