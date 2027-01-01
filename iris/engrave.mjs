// Offline geometry cache. Run with node iris/engrave.mjs. X wraps around
// the pupil, Y follows a fibre from the pupil to its farthest loose tip.
// RGB carries three separate densities, not colours. No source images.
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { palette } from "./spectrum.js";
const here = fileURLToPath(new URL(".", import.meta.url));
const { sin, cos, PI, floor, exp, abs, min, max, sqrt } = Math;
const W = 3072,
  H = 768,
  N = W * H,
  TAU = 2 * PI;
const tissue = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
let seed = 194254;
function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const signed = () => 2 * rand() - 1;
const bell = (x) => exp(-x * x);
const sat = (x) => min(1, max(0, x));
function lattice(count) {
  const samples = Array.from({ length: count }, signed);
  return (x) => {
    const s = (x * count) / W,
      i = floor(s),
      f = s - i,
      a = ((i % count) + count) % count;
    return (
      samples[a] + (samples[(a + 1) % count] - samples[a]) * f * f * (3 - 2 * f)
    );
  };
}
const folds = lattice(36),
  ripple = lattice(107),
  wisps = lattice(268),
  fog = lattice(13),
  ridges = lattice(61);
const ruff = (x) =>
  172 + folds(x) * 30 + ripple(x) * 13 + wisps(x) * 6 + fog(x) * 24;
const rim = (x) => 537 + fog(x) * 32 + folds(x) * 19 + wisps(x) * 7;
function deposit(layer, x, y, energy) {
  const iy = floor(y);
  if (iy < 0 || iy >= H - 1) return;
  const ix = floor(x),
    f = x - ix,
    g = y - iy;
  const a = iy * W + ((ix + W) % W),
    b = iy * W + ((ix + W + 1) % W);
  layer[a] += energy * (1 - f) * (1 - g);
  layer[b] += energy * f * (1 - g);
  layer[a + W] += energy * (1 - f) * g;
  layer[b + W] += energy * f * g;
}
// Local bundles share the same current, then branch around dark crypts.
function flow(x, y) {
  const t = y / 550,
    a = (TAU * x) / W;
  return (
    26 * sin(4 * a + t * 5.2) +
    13 * sin(9 * a - t * 7) +
    4.7 * cos(24 * a + 8 * t) +
    4 * sin(37 * a + 22 * t + sin(11 * a - 11 * t)) +
    1.8 * cos(65 * a - 39 * t) +
    (8 * folds(x) + 4 * ridges(x)) * sin(t * 17 + 3 * sin(a * 8))
  );
}
function light(x, y) {
  const a = (x * TAU) / W;
  const rake = cos(2 * a - 1.53 + 0.53 * sin(a * 3 + y / 147));
  return (
    (0.16 +
      0.87 * ((1 + rake) * 0.5) ** 2 +
      0.32 * (0.5 + 0.5 * cos(5 * a + y / 130))) *
    (0.95 + 0.46 * fog(x) + 0.17 * ridges(x))
  );
}
for (let i = 0; i < 460; i++) {
  const x = ((i + rand()) * W) / 460,
    collar = ruff(x),
    end = rim(x),
    l = light(x, collar);
  const phase = rand() * TAU,
    center = collar + signed() * 62,
    bend = 13 + rand() * 30;
  const strength = (0.13 + rand() ** 2 * 1.75) * (0.65 + 0.38 * ripple(x));
  const length = 64 + rand() * 90,
    turn = signed() * 15;
  for (let j = 0; j < 19; j++) {
    const layer = tissue[j < 10 ? 0 : j < 16 ? 1 : 2];
    const origin = signed(),
      fork = signed(),
      offset = rand() * TAU;
    const start =
      rand() > 0.37 ? 10 + rand() ** 2 * 55 : collar - 30 + signed() * 60;
    const last =
      rand() < 0.26
        ? collar + rand() * 166
        : end + signed() * 72 + rand() ** 9 * 116;
    const power = strength * (0.032 + rand() ** 4 * 0.42) * (j < 10 ? 0.65 : 1);
    let fuzz = 0;
    for (let y = start; y < last; y += 0.72) {
      const t = (y - start) / (last - start),
        yy = y / 550;
      const pod = bell((y - center) / length);
      const split =
        origin * bend * pod + fork * (4 + 12 * yy) * sin(4 * yy + phase);
      const x0 = x + turn * yy + split;
      fuzz = fuzz * 0.91 + signed() * 0.58;
      const xx =
        x0 +
        flow(x0, y) +
        sin(y * 0.059 + offset) * 2 +
        fuzz +
        sin(phase + y * 0.024) * 5;
      const shine =
        (0.56 + 0.44 * sin(offset + 9 * yy + sin(yy * 18 + phase))) ** 2;
      const dye =
        (0.26 + shine) *
        (0.29 +
          1.45 * bell((y - collar) / 88) +
          0.63 * bell((y - 388) / 108) +
          0.78 * bell((y - 39) / 23));
      deposit(
        layer,
        xx,
        y,
        power *
          dye *
          sat(t * 7) *
          sat((1 - t) * 6) *
          (0.4 + rand() ** 2 * 2) *
          (0.42 + l),
      );
    }
  }
}
// Short root bundles hook into an interrupted, scalloped collarette.
for (let i = 0; i < 192; i++) {
  const x = (i * W) / 192 + signed() * 7,
    width = 9 + rand() * 47,
    depth = rand() * 48;
  const value = 0.08 + rand() ** 4 * 0.57,
    side = signed();
  for (let j = 0; j < 13; j++) {
    const d = signed(),
      lean = signed() * 5;
    for (let k = 0; k <= 110; k++) {
      const t = k / 110,
        u = sin(t * PI);
      const xx = x + width * (t - 0.5) + d * 5 + sin(7 * t + side) * 2;
      const y =
        ruff(xx) +
        d * (3 + 10 * u) +
        lean -
        depth * u +
        cos(9 * t) * 4 +
        signed();
      deposit(
        tissue[j % 3],
        xx + flow(xx, y),
        y,
        value * u * (0.25 + rand()) * (0.3 + light(xx, y)),
      );
    }
  }
}
// Shallow etched folds run across the radial fibres. Each one breaks up
// into a fan of neighbouring contour lines with a different catch light.
for (let i = 0; i < 140; i++) {
  const x = rand() * W,
    y =
      i < 23
        ? 17 + rand() * 38
        : i < 50
          ? 74 + rand() * 73
          : 330 + rand() * 218;
  const w = 34 + rand() ** 2 * 460,
    amp = rand() * 12,
    p = rand() * TAU;
  const value = 0.018 + rand() ** 5 * 0.47;
  for (let j = 0; j < 8; j++) {
    const offset = j * 1.7,
      b = signed() * 2;
    for (let k = 0; k < w; k += 0.67) {
      const t = k / w,
        a = x + k;
      const yy =
        y +
        offset +
        sin(t * 4 + p) * amp +
        sin(t * 12 + p) * 2 +
        b +
        (0.05 + (0.35 * y) / 560) * (ruff(a) - 172);
      deposit(
        tissue[1],
        a,
        yy + signed() * 0.57,
        value * sin(PI * t) ** 2 * (1 - j / 9) * (0.25 + rand()),
      );
    }
  }
}
// Long loose silk, pulled sideways as it leaves the limbus.
for (let i = 0; i < 118; i++) {
  const x = rand() * W,
    start = 270 + rand() * 205,
    span = 123 + rand() * 215,
    curl = signed() * 139;
  const v = 0.03 + rand() ** 3 * 0.45,
    phase = rand() * TAU;
  for (let j = 0; j < 10; j++) {
    const bias = signed(),
      a = x + signed() * 3;
    for (let k = 0; k < span; k++) {
      const t = k / span,
        y = start + k;
      const xx =
        a +
        curl * t * t +
        (7 + 13 * t) * sin(t * 6 + phase + bias * 0.26) +
        bias * (3 + t * 27);
      deposit(
        tissue[2],
        xx,
        y,
        v * sin(t * PI) ** 1.5 * (0.25 + rand()) * sat((739 - y) / 125),
      );
    }
  }
}
for (let i = 0; i < 25500; i++) {
  const x = rand() * W,
    y = rand() ** 1.25 * 710,
    v = (0.03 + rand() ** 8 * 1.15) * sat((675 - y) / 215);
  const r = 0.5 + rand() ** 6 * 1.4;
  for (let a = -3; a <= 3; a++)
    for (let b = -2; b <= 2; b++)
      deposit(tissue[2], x + a, y + b, v * bell(a / (r * 1.4)) * bell(b / r));
}
// The inner sphincter is a second woven structure. Short, tapered
// muscle bundles cross the radial grain and turn back at the boundary.
for (let i = 0; i < 240; i++) {
  const x = (i * W) / 240 + signed() * 4,
    angle = (x * TAU) / W;
  const end = 113 + 38 * folds(x) + 38 * rand();
  const b = rand(),
    lean = signed() * 38;
  const intensity = (0.24 + rand() ** 3) * (0.55 + 0.45 * cos(3 * angle + 0.2));
  for (let j = 0; j < 10; j++) {
    const amp = signed() * 18,
      p = rand() * TAU;
    for (let y = 10 + rand() * 4; y < end; y += 0.65) {
      const t = y / end;
      const xx =
        x +
        lean * t +
        amp * sin(t * 4 + b * 2) +
        11 * sin(18 * angle + 6 * t) +
        2 * sin(y * 0.17 + p);
      deposit(
        tissue[1],
        xx,
        y,
        (0.035 + intensity * 0.24) * (0.5 + rand()) * sat((1 - t) * 3),
      );
    }
  }
}
// Lamellae give the outer wall a bevel, with fine glancing reflections.
for (const [y0, amplitude, amount] of [
  [15, 2, 0.22],
  [66, 8, 0.042],
  [446, 32, 0.045],
  [515, 19, 0.077],
  [537, 11, 0.068],
]) {
  for (let j = 0; j < 56; j++) {
    const p = rand() * TAU,
      w = rand() ** 2,
      strength = (0.12 + rand() ** 4) * amount;
    for (let x = 0; x < W; x++) {
      const a = (TAU * x) / W;
      const r =
        y0 +
        amplitude *
          (0.55 * sin(a * 5 + p * 0.2) +
            0.32 * folds(x) +
            0.17 * ripple(x) +
            0.16 * sin(7 * a + p) +
            0.98 * w);
      const val = (0.5 + 0.5 * sin(3 * a + sin(5 * a + p) + y0)) ** 3;
      deposit(tissue[1], x, r + signed() * 0.7, strength * (0.04 + val));
    }
  }
}
// Separable box diffusion with periodic horizontal boundaries.
function diffuse(layer, r) {
  const tmp = new Float32Array(N),
    dst = new Float32Array(N);
  for (let y = 0; y < H; y++) {
    const j = y * W;
    let sum = 0;
    for (let x = -r; x <= r; x++) sum += layer[j + ((x + W) % W)];
    for (let x = 0; x < W; x++) {
      tmp[j + x] = sum / (r * 2 + 1);
      sum += layer[j + ((x + r + 1) % W)] - layer[j + ((x - r + W) % W)];
    }
  }
  for (let x = 0; x < W; x++) {
    let sum = 0;
    for (let y = 0; y <= r; y++) sum += tmp[y * W + x];
    for (let y = 0; y < H; y++) {
      dst[y * W + x] = sum / (r * 2 + 1);
      if (y + r + 1 < H) sum += tmp[(y + r + 1) * W + x];
      if (y >= r) sum -= tmp[(y - r) * W + x];
    }
  }
  return dst;
}
const sum = tissue[0].map((v, i) => v + tissue[1][i] + tissue[2][i]);
const scatter = diffuse(sum, 4),
  bloom = diffuse(diffuse(sum, 17), 22);
const map = Buffer.alloc(N * 3);
for (let x = 0; x < W; x++) {
  const edge = rim(x),
    root = 7 + 3 * wisps(x) + 2 * ripple(x),
    ridge = ruff(x);
  for (let y = 0; y < H; y++) {
    const i = x + y * W,
      a = (x * TAU) / W,
      depth = light(x, y);
    const key = depth + 0.38;
    const outer = bell((y - edge) / 26);
    const veil =
      0.078 * bell((y - 310) / 240) +
      0.081 * outer +
      0.063 * bell((y - ridge) / 85) +
      0.103 * bell((y - 52) / 55);
    const cut = sat((y - root) / 8) * sat((755 - y) / 68);
    const inner =
      bell((y - root - 8) / 4) * (0.11 + 0.11 * ridges(x) + 0.09 * sin(8 * a));
    const shade = 1 - 0.53 * bell((y - 264 - 19 * sin(7 * a)) / 41);
    const glow = (scatter[i] * 0.33 + bloom[i] * 0.75 + veil) * (depth + 0.2);
    const layers = [
      glow + tissue[0][i] * key,
      tissue[1][i] * key + inner,
      tissue[2][i] * (0.65 + depth * 0.6),
    ];
    for (let c = 0; c < 3; c++)
      map[3 * i + c] =
        Math.round(63 * sat(sqrt(layers[c] * cut * shade * 0.65))) * 4;
  }
}
await sharp(map, { raw: { width: W, height: H, channels: 3 } })
  .webp({ lossless: true, effort: 4 })
  .toFile(here + "fibres.webp");
// Generate the first paint and no-WebGL plates from the same density field.
const size = 1024;
for (const ink of [0, 1]) {
  const image = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = ((x + 0.5 - size / 2) * 2.64) / size,
        dy = ((y + 0.5 - size / 2) * 2.64) / size;
      const u = ((Math.atan2(dy, dx) / TAU + 1) % 1) * W,
        v = ((Math.hypot(dx, dy) - 0.28) * H) / 1.04;
      let d = 0;
      if (v >= 0 && v < H - 1) {
        const a = floor(u),
          b = floor(v),
          fx = u - a,
          fy = v - b;
        for (let c = 0; c < 3; c++) {
          const k = 3 * (b * W + a) + c,
            l = 3 * (b * W + ((a + 1) % W)) + c;
          const m =
            ((1 - fy) * ((1 - fx) * map[k] + fx * map[l]) +
              fy * ((1 - fx) * map[k + 3 * W] + fx * map[l + 3 * W])) /
            255;
          d += m * m;
        }
      }
      const color = palette(d, ink);
      for (let c = 0; c < 3; c++) image[3 * (y * size + x) + c] = color[c];
    }
  await sharp(image, { raw: { width: size, height: size, channels: 3 } })
    .webp({ quality: 92, smartSubsample: true })
    .toFile(here + (ink ? "vermilion" : "azure") + ".webp");
}
