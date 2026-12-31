// Deterministic long exposure of the same orbits animated by the browser.
// Regenerate with node horizon/expose.mjs. No external imagery.
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { width, height, project, seeded } from "./orbits.js";
import { palette } from "../iris/spectrum.js";
const root = fileURLToPath(new URL(".", import.meta.url));
const { sin, cos, PI, max, min, hypot, exp, abs, pow, floor } = Math;
const rand = seeded(7093),
  signed = () => 2 * rand() - 1;
const S = 256,
  W = S * width,
  H = S * height,
  N = W * H;
const scene = new Float32Array(N),
  dust = new Float32Array(N),
  gas = new Float32Array(N);
const sq = (x) => x * x;
const bell = (x) => exp(-x * x);
const sat = (x) => min(1, max(0, x));
function plot(field, x, y, v) {
  const px = W / 2 + x * S,
    py = H / 2 + y * S;
  const a = floor(px),
    b = floor(py);
  if (a < 0 || a >= W - 1 || b < 0 || b >= H - 1) return;
  const f = px - a,
    g = py - b,
    i = a + b * W;
  field[i] += v * (1 - f) * (1 - g);
  field[i + 1] += v * f * (1 - g);
  field[i + W] += v * (1 - f) * g;
  field[i + W + 1] += v * f * g;
}
function soften(field, r) {
  const a = new Float32Array(N),
    b = new Float32Array(N),
    k = 1 / (2 * r + 1);
  for (let y = 0; y < H; y++) {
    const p = y * W;
    let s = 0;
    for (let i = 0; i <= r; i++) s += field[p + i];
    for (let x = 0; x < W; x++) {
      a[p + x] = max(0, s * k);
      if (x + r + 1 < W) s += field[p + x + r + 1];
      if (x >= r) s -= field[p + x - r];
    }
  }
  for (let x = 0; x < W; x++) {
    let s = 0;
    for (let y = 0; y <= r; y++) s += a[x + W * y];
    for (let y = 0; y < H; y++) {
      b[x + y * W] = max(0, s * k);
      if (y + r + 1 < H) s += a[x + W * (y + r + 1)];
      if (y >= r) s -= a[x + W * (y - r)];
    }
  }
  return b;
}
function diffuse(field, r) {
  return soften(soften(field, r), r);
}
// Tangential distortion of background light increases close to the shadow.
for (let i = 0; i < 15800; i++) {
  const a = rand() * PI * 2,
    r = 1.012 + rand() ** 1.6 * 4.8;
  const mag = 1 + 1.3 / (r - 0.98),
    steps = min(97, 3 + floor(mag * rand() * 2));
  const lum = (0.012 + rand() ** 10 * 0.74) * (0.32 + 0.68 * rand());
  const extent = steps * (0.16 + rand() * 0.82);
  for (let j = 0; j < steps; j++) {
    const u = j / steps - 0.5,
      phi = a + (extent * u) / (S * r);
    const b = r + signed() * 0.0017;
    plot(dust, b * cos(phi), b * sin(phi), lum * sq(cos(PI * u)));
  }
}
const sky = soften(dust, 1);
for (let i = 0; i < N; i++) {
  const x = ((i % W) - W / 2) / S,
    y = (floor(i / W) - H / 2) / S,
    r = hypot(x, y);
  const a = Math.atan2(y, x);
  const fog = bell((r - 1.09) / 0.47) * (0.8 - 0.35 * cos(a));
  const aura = bell(y / 0.33) * bell(x / 3.6);
  const skyLight = 0.002 + 0.014 * fog + 0.013 * aura;
  const scatter = 0.3 + 0.7 * bell(y / 1.52);
  scene[i] = r < 1 ? 0 : (dust[i] * 0.68 + sky[i] * 0.95) * scatter + skyLight;
}
// Neighbouring plasma streamlines share disturbances at three scales.
const pt = { x: 0, y: 0 };
function sheet(layer, count) {
  const back = layer === 0,
    secondary = layer === 2;
  gas.fill(0);
  for (let k = 0; k < count; k++) {
    const radius = 1.48 + rand() ** 1.36 * 4.7;
    const phase = rand() * PI * 2,
      span = rand(),
      z = signed() * signed();
    const line = 0.044 + rand() ** 6 * 1.48;
    const inner = sat((radius - 1.48) * 8);
    const band =
      0.5 +
      0.25 * cos(13 * radius + sin(17 * radius)) +
      0.22 * sin(33 * radius) +
      0.19 * sin(58 * radius);
    const emissivity =
      (0.22 + band) * line * inner * exp(-(radius - 1.85) * 0.84);
    const slices = floor(S * PI * (secondary ? 1 : radius) * 1.04);
    const base = (back ? PI : 0) + rand() * 0.0008;
    for (let j = 0; j < slices; j++) {
      const a = base + (PI * j) / slices;
      const shear = a + radius * 1.94;
      const whorl =
        sin(shear * 6 + 0.91 * sin(5 * a - radius * 8)) +
        sin(a * 11 + radius * 21) * 0.47;
      const turbulence =
        0.4 * sin(a * 22 + radius * 8 + whorl) +
        0.24 * sin(a * 55 - radius * 17);
      const r =
        radius +
        (0.038 * whorl + 0.023 * turbulence + 0.014 * sin(a * 17 + phase)) *
          abs(sin(a));
      project(r, a, layer, pt);
      const x = pt.x;
      const y =
        pt.y +
        (0.041 * z * (1 + 0.46 * whorl) +
          0.009 * sin(9 * a + phase) +
          0.006 * turbulence +
          0.003 * signed()) *
          (secondary ? 0.22 : 1);
      const d = hypot(x, y);
      if ((back || secondary) && d < 1) continue;
      const beam = 1 - 0.45 * cos(a);
      const haze =
        0.66 + 0.42 * sin(2 * a + phase) + 0.28 * whorl + 0.25 * turbulence;
      const islands =
        0.17 + 0.83 * sq(0.5 + 0.5 * cos((5 + span * 14) * a + phase + whorl));
      let value =
        emissivity * beam * beam * islands * max(0.045, haze) * (0.5 + rand());
      if (secondary) value *= 0.42 * abs(sin(a));
      else value *= back ? 0.51 : 0.46;
      plot(gas, x, y, value);
    }
  }
  for (let i = 0; i < N; i++) {
    const a = gas[i];
    if (!a) continue;
    if (layer === 1) scene[i] *= 1 / (1 + a * 1.1);
    scene[i] += a;
  }
}
sheet(0, 1390);
sheet(2, 580);
// The narrow photon orbit and a set of fading, discontinuous echoes.
for (let i = 0; i < N; i++) {
  const x = ((i % W) - W / 2) / S,
    y = (floor(i / W) - H / 2) / S,
    r = hypot(x, y);
  if (r < 0.97 || r > 1.32) continue;
  const a = Math.atan2(y, x);
  const light = 0.58 - 0.44 * x + 0.19 * sin(3 * a + 0.7) + 0.08 * cos(8 * a);
  const rim = bell((r - 1) / 0.0052) * 1.38 + bell((r - 1.007) / 0.018) * 0.17;
  const echo =
    bell((r - 1.022) / 0.0027) * 0.28 + bell((r - 1.06) / 0.009) * 0.09;
  scene[i] +=
    max(0.11, light) * (rim + echo * (0.52 + 0.48 * sin(5 * a + 0.9)));
}
sheet(1, 1370);
const soft = diffuse(scene, 3),
  halo = diffuse(scene, 20),
  air = diffuse(scene, 71);
const frames = [Buffer.alloc(3 * N), Buffer.alloc(3 * N)];
for (let i = 0; i < N; i++) {
  const x = ((i % W) - W / 2) / S,
    y = (floor(i / W) - H / 2) / S,
    d = hypot(x, y);
  const veil =
    sat((width / 2 - abs(x)) / 0.92) * sat((height / 2 - abs(y)) / 0.46);
  const rim = sat((d - 0.91) * 14);
  const occlusion = max(rim, sat((y - 0.07) * 8) * sat((0.85 - y) * 5));
  const g =
    scene[i] * 0.87 +
    0.27 * soft[i] +
    0.34 * halo[i] * occlusion +
    0.49 * air[i] * occlusion;
  const exposure = max(0, g * (0.81 + 0.38 * rand()) * veil);
  for (let ink = 0; ink < 2; ink++) {
    const rgb = palette(exposure, ink);
    for (let c = 0; c < 3; c++) frames[ink][3 * i + c] = rgb[c];
  }
}
for (const [i, f] of frames.entries()) {
  await sharp(f, { raw: { width: W, height: H, channels: 3 } })
    .webp({ quality: 94, smartSubsample: true })
    .toFile(root + (i ? "vermilion" : "azure") + ".webp");
}
