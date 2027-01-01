// Cache faint starlight and scattered light from the disk. The disk
// itself is reconstructed at runtime from the orbit table and gas field.
import sharp from "sharp";
import { ray, geodesics, gauss, clamp, seeded, smooth } from "./orbits.js";
import { extent, height, plane } from "./thread.js";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url));
const { PI, abs, hypot, sin, cos, floor, min, max, sqrt } = Math;
const map = geodesics(),
  rand = seeded(241);
const scale = 216,
  w = scale * extent,
  h = Math.round(scale * height),
  n = w * h;
const soft = new Float32Array(n),
  light = new Float32Array(n),
  p = {};
for (let j = 0; j < h; j++)
  for (let i = 0; i < w; i++) {
    const x = (i - w / 2) / scale,
      y = (j - h / 2) / scale,
      k = j * w + i;
    const b = hypot(x, y);
    ray(map, x, y, p);
    const rim =
      gauss((b - 1.006) * 146) * 0.63 +
      gauss((b - 1.023) * 38) * 0.105 +
      gauss((b - 1.058) * 12) * 0.033;
    const orbit = (1 - 0.74 * x) * rim * (0.055 + 0.945 * p.cover);
    light[k] = max(0, orbit);
    soft[k] = min(1.4, p.i) + light[k];
  }
// The bending of distant point sources is strongest along the critical curve.
for (let i = 0; i < 26500; i++) {
  const a = rand() * 2 * PI,
    r = 1.007 + rand() ** 1.2 * 4.9;
  const elongation = 1 + 1.3 / (r - 0.94);
  const size = 0.42 + rand() ** 9 * 1.22;
  const lum = (0.0006 + rand() ** 16 * 0.42) * (0.2 + 0.8 * rand());
  const len = Math.ceil(elongation * size);
  for (let j = -len; j <= len; j++) {
    const phi = a + j / (scale * r);
    const x = w / 2 + cos(phi) * r * scale,
      y = h / 2 + sin(phi) * r * scale;
    if (x < 4 || y < 4 || x > w - 5 || y > h - 5) continue;
    for (let b = -2; b <= 2; b++)
      for (let u = -2; u <= 2; u++) {
        const dx = floor(x) + u,
          dy = floor(y) + b;
        light[dy * w + dx] +=
          (lum *
            gauss((j / len) * 1.8) *
            gauss((dx - x) / size) *
            gauss((dy - y) / size)) /
          size;
      }
  }
}
function blur(src, r) {
  const a = new Float32Array(n),
    dst = new Float32Array(n);
  for (let j = 0; j < h; j++) {
    let sum = 0;
    for (let i = -r; i < w; i++) {
      if (i + r < w) sum += src[j * w + i + r];
      if (i > r) sum -= src[j * w + i - r - 1];
      if (i >= 0) a[j * w + i] = sum / (2 * r + 1);
    }
  }
  for (let i = 0; i < w; i++) {
    let sum = 0;
    for (let j = -r; j < h; j++) {
      if (j + r < h) sum += a[(j + r) * w + i];
      if (j > r) sum -= a[(j - r - 1) * w + i];
      if (j >= 0) dst[j * w + i] = sum / (2 * r + 1);
    }
  }
  return dst;
}
const small = blur(blur(soft, 5), 5),
  mid = blur(blur(soft, 24), 24),
  wide = blur(blur(soft, 84), 84);
const cache = Buffer.alloc(n);
for (let k = 0; k < n; k++) {
  const x = ((k % w) - w / 2) / scale,
    y = (floor(k / w) - h / 2) / scale;
  const b = hypot(x, y);
  const scatter = 0.113 * small[k] + 0.13 * mid[k] + 0.135 * wide[k];
  const mask =
    0.09 + 0.91 * max(smooth((b - 0.81) * 6), gauss((y - 0.18) / 0.2));
  const flare = 0.016 * gauss((y - 0.045) / 0.042) * gauss((x + 1.74) / 1.6);
  const edge =
    smooth((height * 0.5 - abs(y)) * 2.2) *
    smooth((extent * 0.5 - abs(x)) * 1.3);
  cache[k] =
    255 *
    clamp(
      sqrt(
        ((light[k] + scatter * mask + flare) * (0.93 + 0.14 * rand()) * edge) /
          1.35,
      ),
    );
}
const sky = sharp(cache, { raw: { width: w, height: h, channels: 1 } });
if (process.argv.includes("--mobile")) {
  await sky
    .resize(1440)
    .webp({ quality: 88 })
    .toFile(here + "sky-mobile.webp");
} else {
  await sky.webp({ quality: 95 }).toFile(here + "sky.webp");
  const gas = await sharp(here + "gas.webp")
    .greyscale()
    .raw()
    .toBuffer();
  const pixels = new Uint32Array(n);
  const display = plane(w, h, scale, 0, gas, cache, w, h, map, pixels);
  display.integrate(0, h);
  display.draw({ t: 0, boost: 0, age: 9, burst: 0, ink: 0, reach: 0 });
  await sharp(Buffer.from(pixels.buffer), {
    raw: { width: w, height: h, channels: 4 },
  })
    .resize(1440)
    .webp({ quality: 90 })
    .toFile(here + "azure.webp");
}
