// Build a seamless field of optical densities in log-radius and azimuth.
// The channels are separately advected in the live renderer.
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { W, H, seeded, clamp } from "./orbits.js";
const here = fileURLToPath(new URL(".", import.meta.url));
const { PI, cos, sin, exp, floor, abs } = Math;
const random = seeded(28913);
const t = Float32Array.from({ length: 1024 * 1024 }, () => random() * 2 - 1);
function noise(x, y, period) {
  const a = floor(x),
    b = floor(y),
    i = (b & 1023) * 1024,
    j = ((b + 1) & 1023) * 1024;
  const l = ((a % period) + period) % period,
    r = (l + 1) % period;
  let u = x - a,
    v = y - b;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  return (
    (t[i + l] * (1 - u) + t[i + r] * u) * (1 - v) +
    (t[j + l] * (1 - u) + t[j + r] * u) * v
  );
}
function fbm(u, v, n, m, octaves) {
  let value = 0,
    amp = 1;
  for (let k = 0; k < octaves; k++) {
    value += noise(u * n, v * m, n) * amp;
    n *= 2;
    m *= 2;
    amp *= 0.58;
  }
  return value;
}
const raw = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const u = x / W,
      v = y / H;
    const q = fbm(u + 0.24 * v, v, 7, 12, 6),
      w = fbm(u - 0.4 * v, v, 8, 16, 6);
    const angle = u + 0.023 * w + 0.014 * q;
    const rad = v + 0.023 * q + 0.014 * w + 0.003 * fbm(angle, v, 37, 57, 4);
    const p = fbm(angle + 0.52 * rad, rad, 10, 29, 7);
    const z = fbm(angle + 0.98 * rad + 0.005 * p, rad + 0.011 * p, 15, 44, 7);
    const billow = fbm(angle + 0.44 * rad, rad + 0.012 * p, 5, 10, 6);
    const ribbon = fbm(u + 0.45 * v, v + 0.005 * z + 0.009 * q, 9, 120, 5);
    const detail = fbm(u + 0.34 * v, v + 0.006 * p, 48, 175, 5);
    const turb = fbm(u - 0.16 * v, v + 0.009 * w + 0.005 * q, 21, 32, 6);
    // Dense knots stretch into asymmetric tails at the inner edge. A
    // smoother channel carries these shapes through the foreshortened front.
    const knot = (cx, cy, spread) => {
      const d = v - cy + q * 0.014;
      const az = sin(PI * (u - cx + d * 0.68 + 0.005 * w));
      return exp((-az * az) / (spread * spread) - (d * d) / 0.0024);
    };
    const hot =
      knot(0.34, 0.204, 0.118) +
      0.87 * knot(0.81, 0.314, 0.19) +
      0.91 * knot(0.09, 0.39, 0.102);
    const index = (y * W + x) * 3;
    raw[index] =
      255 *
      clamp(
        0.475 +
          0.28 * billow +
          0.153 * p +
          0.094 * z +
          0.069 * ribbon +
          0.04 * detail +
          0.36 * hot,
      );
    raw[index + 1] =
      255 *
      clamp(
        0.49 + 0.22 * turb + 0.09 * z + 0.12 * q + 0.125 * billow + 0.31 * hot,
      );
    raw[index + 2] =
      255 * clamp(0.5 + 0.235 * ribbon + 0.14 * detail + 0.135 * w);
  }
// Stack three monochrome planes to avoid subsampling fine coloured
// structure. Browser and preview plate both decode the same cache.
const planes = Buffer.alloc(raw.length);
for (let i = 0; i < W * H; i++)
  for (let k = 0; k < 3; k++) planes[i + k * W * H] = raw[3 * i + k];
const smooth = await sharp(planes.subarray(W * H, 2 * W * H), {
  raw: { width: W, height: H, channels: 1 },
})
  .blur(3.4)
  .greyscale()
  .raw()
  .toBuffer();
smooth.copy(planes, W * H);
const mobile = process.argv.includes("--mobile");
const atlas = sharp(planes, { raw: { width: W, height: H * 3, channels: 1 } });
if (mobile) atlas.resize(W / 2);
await atlas
  .webp({ quality: mobile ? 78 : 85 })
  .toFile(here + (mobile ? "gas-mobile.webp" : "gas.webp"));
