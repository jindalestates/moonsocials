// NASA/GSFC/Arizona State University, LRO LROC and LOLA, CGI Moon Kit.
// https://science.nasa.gov/svs/cgi-moon-kit/
// Place lroc_color_poles_8k.tif and ldem_64_uint.tif from that page in
// qa-output/ and run node scripts/moon-hd.mjs to rebuild the web textures.
import sharp from "sharp";

const color = "qa-output/lroc_color_poles_8k.tif";
const dem = "qa-output/ldem_64_uint.tif";
sharp.concurrency(2);
sharp.cache(false);

for (const [file, width] of [[color, 8192], [dem, 23040]]) {
  const info = await sharp(file).metadata();
  if (info.width !== width || info.height !== width / 2) throw new Error(`Unexpected dimensions for ${file}`);
}

// Average the elevation samples before differentiating. Retain the half-metre
// precision of the unsigned 16-bit DEM through the resize. Only the latitude
// range needed by the camera is decoded for the higher density strip.
async function slopes(width, strip, write) {
  const height = width / 2;
  const rows = strip ? height * 0.4 : height;
  const cols = strip ? width / 2 : width;
  const start = strip ? width * 0.825 : 0;
  const source = sharp(dem).pipelineColourspace("grey16");
  if (strip) source.extract({ left: 0, top: 1726, width: 23040, height: 4612 });
  const raw = await source.resize(width, strip ? rows + 2 : rows, { fit: "fill" })
    .toColourspace("grey16").raw({ depth: "ushort" }).toBuffer();
  const samples = new Uint16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2);
  const metres = 1737400 * Math.PI / height;
  for (let y = 0; y < rows; y++) {
    const row = strip ? y + 1 : y;
    const latitude = (0.5 - (strip ? 0.15 : 0) - (y + 0.5) / height) * Math.PI;
    const east = 0.87 / (4 * metres * Math.max(0.14, Math.cos(latitude)));
    const south = 0.49 / (4 * metres);
    const above = Math.max(0, row - 1) * width;
    const below = Math.min(strip ? rows + 1 : rows - 1, row + 1) * width;
    for (let i = 0; i < cols; i++) {
      const x = (i + start) % width;
      const west = row * width + (x + width - 1) % width;
      const right = row * width + (x + 1) % width;
      const slope = (samples[right] - samples[west]) * east
        + (samples[below + x] - samples[above + x]) * south;
      write(y * cols + i, Math.tanh(4.5 * slope));
    }
  }
}

const byte = (v) => Math.max(0, Math.min(255, Math.round(v)));
async function atlas() {
  const { data, info } = await sharp(color).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // Match the warm highlights and subdued maria of the existing design. A
  // gentle relief pass preserves the smallest ridges under the moving key.
  await slopes(info.width, false, (i, slope) => {
    const p = i * 3;
    const green = data[p + 1];
    const level = 177 + (green - 151) * (green > 151 ? 0.69 : 0.52) + 51 * slope;
    data[p] = byte(level + 26 + (data[p] - green - 2) * 0.65);
    data[p + 2] = byte(level - 11 + (data[p + 2] - green + 6) * 0.65);
    data[p + 1] = byte(level);
  });
  for (const [name, width, quality] of [["preview", 2048, 82], ["4k", 4096, 84], ["8k", 8192, 82]]) {
    const result = await sharp(data, { raw: info }).resize(width).webp({ quality })
      .toFile(`public/bg/moon-atlas-${name}.webp`);
    console.log(name, result.size);
  }
}

async function terrain() {
  const raw = { width: 5760, height: 2304, channels: 1 };
  const shade = Buffer.alloc(raw.width * raw.height);
  await slopes(raw.width * 2, true, (i, slope) => {
    shade[i] = byte(127.5 + 127.5 * slope);
  });
  const result = await sharp(shade, { raw }).webp({ quality: 78 }).toFile("public/bg/lunar-relief-hd.webp");
  console.log("relief", result.size);
}

await atlas();
await terrain();
