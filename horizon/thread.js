import { W, H, ray, gauss, tone, color } from "./orbits.js";
const { cos, sin, exp, min, max, abs, log } = Math;
export const extent = 10,
  height = 5.6;
// Compress a turbulent density range into the exposure table.
const heat = Float32Array.from(
  { length: 1536 },
  (_, i) => 1.46 * exp((i / 1024 - 1.005) * 3.3),
);
const clampLocal = (x) => min(1, max(0, x));
function phases(s, offsets, width, rows) {
  const t = s.t + s.boost + 0.47;
  // Two overlapping flow windows. Each unwinds while its weight is zero.
  // This keeps differential rotation from winding the disk into stripes.
  const half = t / 2.8,
    k = Math.floor(half),
    alpha = half - k;
  for (let j = 0; j < rows; j++) {
    const v = j / rows,
      r = 2 * exp(v * 2.15);
    const vel = 0.139 * (3 / r) ** 1.5;
    const spin = 0.106 * t;
    const i = j * 6;
    offsets[i] = width * (spin + (vel - 0.106) * 2.8 * alpha);
    offsets[i + 1] = width * (spin + (vel - 0.106) * 2.8 * (alpha - 1));
    offsets[i + 2] =
      width * (0.081 * t + 0.112 * v + 0.034 * sin(v * 8 + 0.61 * t));
    offsets[i + 3] =
      width * (0.137 * t - 0.37 * v + 0.022 * cos(v * 17 - 0.85 * t));
    const wave = gauss((r - 2.4 - s.age * 3.4) / 0.93);
    offsets[i + 4] = 1 + wave * 2.4 * (1 - exp(-s.age * 12)) + s.burst * 0.55;
    offsets[i + 5] = alpha * alpha * (3 - 2 * alpha);
  }
}
const levels = Float32Array.from({ length: 8192 }, (_, i) => tone(i / 1024));
function ramp(ink) {
  const lut = new Uint32Array(8192);
  for (let i = 0; i < lut.length; i++) {
    const t = levels[i];
    let rgba = 0xff000000;
    for (let k = 0; k < 3; k++)
      rgba |=
        Math.round(color(t, 0, k) * (1 - ink) + color(t, 1, k) * ink) <<
        (8 * k);
    lut[i] = rgba;
  }
  return lut;
}
// Cache the per-pixel lens transform once. The CPU then only visits
// illuminated pixels and samples the three moving planes each frame.
export function plane(
  w,
  h,
  scale,
  angle,
  gas,
  sky,
  sw,
  sh,
  table,
  rgba,
  width = W,
) {
  // Both atlases stack three density fields with power-of-two row widths.
  const total = gas.length / 3,
    rows = total / width,
    mask = width - 1,
    warp = (0.1 * rows) / H,
    offsets = new Float32Array(rows * 6);
  const c = cos(angle) / scale,
    d = sin(angle) / scale;
  const n = w * h,
    p = {},
    index = new Int32Array(n),
    u = new Float32Array(n);
  const row = new Uint16Array(n),
    power = new Float32Array(n),
    light = new Float32Array(n);
  const foreshortening = new Float32Array(n);
  let count = 0,
    lut = ramp(0),
    last = 0;
  const background = new Uint32Array(n);
  function integrate(y0, y1) {
    for (let j = y0; j < y1; j++) {
      const cy = j - h * 0.5;
      for (let i = 0; i < w; i++) {
        const cx = i - w * 0.5,
          x = c * cx + d * cy,
          y = c * cy - d * cx;
        const at = j * w + i;
        if (abs(x) > extent / 2 || abs(y) > height / 2) {
          background[at] = lut[0];
          continue;
        }
        const loc =
          min(sh - 1, Math.floor((y / height + 0.5) * sh)) * sw +
          min(sw - 1, Math.floor((x / extent + 0.5) * sw));
        const a = sky[loc] / 255;
        const base = a * a * 1.35;
        ray(table, x, y, p);
        if (base < 0.0007 && p.i < 0.0009) {
          background[at] = lut[0];
          continue;
        }
        index[count] = at;
        light[count] = base * 1024;
        if (p.i > 0.0009) {
          row[count] = min(
            rows - 1,
            Math.floor((log(p.r * 0.5) * rows) / 2.15),
          );
          u[count] = p.u * width;
          const edge =
            clampLocal((extent / 2 - abs(x)) * 1.35) *
            clampLocal((height / 2 - abs(y)) * 2.2);
          power[count] = p.i * 1024 * edge * edge;
          foreshortening[count] =
            clampLocal((y + 0.01) * 8) * clampLocal((1 - y) * 3) * 0.62;
        }
        count++;
      }
    }
  }
  function draw(s, target = rgba) {
    phases(s, offsets, width, rows);
    if (
      Math.abs(last - s.ink) > 0.005 ||
      (last !== s.ink && (s.ink === 0 || s.ink === 1))
    ) {
      last = s.ink;
      lut = ramp(last);
    }
    target.set(background);
    const hand = s.reach > 0.01;
    const px = w / 2 + s.px * scale,
      py = h / 2 + s.py * scale;
    const inv = 5 / (scale * scale);
    for (let k = 0; k < count; k++) {
      const j = row[k],
        dest = index[k];
      let value = light[k];
      if (j) {
        const o = j * 6,
          x = u[k];
        const a = x + offsets[o],
          b = x + offsets[o + 1],
          m = x + offsets[o + 2],
          f = x + offsets[o + 3];
        const gutter = total + j * width;
        const cloud = gas[gutter + ((m | 0) & mask)];
        const base =
          min(rows - 1, max(0, j + (((cloud - 128) * warp) | 0))) * width;
        const first = gas[base + ((a | 0) & mask)],
          second = gas[base + ((b | 0) & mask)];
        const ribbon = gas[total + gutter + ((f | 0) & mask)];
        const e =
          (first + (second - first) * offsets[o + 5]) * 4.05 +
          cloud * 2.45 +
          ribbon * 1.5;
        const energy = (e + (cloud * 7 + 128 - e) * foreshortening[k]) | 0;
        value += heat[min(1535, energy)] * power[k] * offsets[o + 4];
      }
      if (hand) {
        const dx = (dest % w) - px,
          dy = ((dest / w) | 0) - py;
        const r = 1 + (dx * dx + dy * dy) * inv;
        value *= 1 + (1.5 * s.reach) / (r * r);
      }
      target[dest] = lut[min(8191, value | 0)];
    }
  }
  return { integrate, draw };
}
export function unpack(img) {
  const c =
    typeof document === "undefined"
      ? new OffscreenCanvas(img.width, img.height)
      : document.createElement("canvas");
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const bytes = ctx.getImageData(0, 0, c.width, c.height).data;
  const field = new Uint8Array(c.width * c.height);
  for (let i = 0; i < field.length; i++) field[i] = bytes[4 * i];
  c.width = 0;
  return field;
}
