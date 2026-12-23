// Rebuild with node scripts/lunar-relief.mjs /path/to/ldem_16_uint.tif
// Elevation data: NASA/GSFC, LRO Lunar Orbiter Laser Altimeter (LOLA).
// CGI Moon Kit, https://science.nasa.gov/svs/cgi-moon-kit/
import sharp from "sharp";

const { data, info } = await sharp(process.argv[2])
  .toColourspace("grey16").raw({ depth: "ushort" }).toBuffer({ resolveWithObject: true });
if (info.width !== 5760 || info.height !== 2880 || info.channels !== 1) {
  throw new Error("Expected the 16 samples per degree unsigned elevation grid");
}

// Bake a grazing-light term only for the strip visited by the camera.
// Samples are in half-metres, wrapped at the antimeridian.
const elevation = (x, y) => data.readUInt16LE(2 * (y * 5760 + (x + 5760) % 5760)) / 2;
const spacing = 1737400 * Math.PI / 2880;
const width = 2880;
const height = 1152;
const field = Buffer.alloc(width * height);
for (let row = 0; row < height; row++) {
  const y = row + 432;
  const latitude = (0.5 - y / 2880) * Math.PI;
  for (let col = 0; col < width; col++) {
    const x = col - 1008;
    const east = (elevation(x + 1, y) - elevation(x - 1, y)) / (2 * spacing * Math.cos(latitude));
    const south = (elevation(x, y + 1) - elevation(x, y - 1)) / (2 * spacing);
    const slope = 0.87 * east + 0.49 * south;
    field[row * width + col] = Math.round(127.5 + 127.5 * Math.tanh(slope * 4.5));
  }
}
await sharp(field, { raw: { width, height, channels: 1 } })
  .webp({ quality: 88 }).toFile("public/bg/lunar-relief.webp");
