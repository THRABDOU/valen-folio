// Schwarzschild null orbits in the ray plane. u = Schwarzschild radius / r.
// Distances on screen are measured in shadow radii. Cache the integration
// in (impact, deflection) coordinates for all pixels and both renderers.
export const B = 2048,
  A = 384,
  limit = 6,
  W = 2048,
  H = 768;
const { PI, sin, cos, min, max, exp, sqrt, atan2, log } = Math;
export function geodesics() {
  const data = new Float32Array(B * A);
  const h = (2 * PI) / (A - 1);
  for (let i = 0; i < B; i++) {
    let u = 0,
      v = 1 / (2.598076211 * Math.max(0.005, (i * limit) / (B - 1)));
    for (let j = 1; j < A; j++) {
      // Velocity Verlet with two substeps. Terminate on capture or escape.
      for (let k = 0; k < 2; k++) {
        v += 0.25 * h * u * (1.5 * u - 1);
        u += v * 0.5 * h;
        v += 0.25 * h * u * (1.5 * u - 1);
      }
      if (u < 0) break;
      data[j * B + i] = min(1, u);
      if (u >= 1) {
        for (let k = j + 1; k < A; k++) data[k * B + i] = 1;
        break;
      }
    }
  }
  return data;
}
export function hit(map, b, theta) {
  const x = min(B - 1.001, b * ((B - 1) / limit)),
    y = min(A - 1.001, theta * ((A - 1) / (2 * PI)));
  const a = x | 0,
    c = y | 0,
    i = c * B + a;
  const u = map[i] + (x - a) * (map[i + 1] - map[i]),
    v = map[i + B] + (x - a) * (map[i + B + 1] - map[i + B]);
  return u + (y - c) * (v - u);
}
export const clamp = (x) => min(1, max(0, x));
export const smooth = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
export const gauss = (x) => exp(-x * x);
export function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
// The inner gas fades through the plunging region. The near side
// occludes the faint higher-order image where their paths cross.
export function ray(map, x, y, out, inc = 0.099) {
  const b = sqrt(x * x + y * y) + 1e-8;
  const a = atan2(inc * b, y);
  const phi = atan2(
    y,
    x *
      (inc +
        0.84 * smooth((-y - 0.13) / 1.01) +
        0.22 * smooth((y - 0.46) / 0.67)),
  );
  const u = hit(map, b, a),
    u2 = b > 1 && b < 2.3 ? hit(map, b, a + PI) : 0;
  out.r = 0;
  out.i = 0;
  out.u = 0;
  let cover = 1;
  out.cover = 1;
  for (let k = 0; k < 2; k++) {
    const inv = k ? u2 : u;
    if (inv < 0.058 || inv > 0.508) continue;
    const r = 1 / inv;
    const power = smooth((r - 2.03) / 1.08) * smooth((16.9 - r) / 9.6);
    const doppler =
      sqrt(max(0.05, 1 - 1.46 * inv)) / (1 + 1.75 * x * inv * sqrt(inv));
    const value =
      power *
      (3.24 * inv) ** 2.61 *
      doppler ** 2.41 *
      (k ? 0.39 * exp(-3.2 * (b - 1)) : 1 - 0.56 * smooth(-y)) *
      cover;
    if (value > out.i) {
      out.i = value;
      out.r = r;
      out.u = (phi / (2 * PI) + 1 + (k ? 0.5 : 0)) % 1;
    }
    cover = 1 - 0.96 * power;
    if (!k) out.cover = cover;
  }
  return out;
}
const colours = [
  [
    [2, 3, 5],
    [4, 11, 20],
    [9, 31, 54],
    [17, 64, 96],
    [31, 106, 150],
    [69, 170, 211],
    [147, 222, 246],
    [223, 246, 255],
    [255, 255, 255],
  ],
  [
    [2, 3, 5],
    [19, 6, 10],
    [56, 11, 17],
    [113, 22, 20],
    [182, 46, 20],
    [242, 96, 34],
    [255, 165, 77],
    [255, 221, 167],
    [255, 253, 241],
  ],
];
export function color(t, ink, c) {
  const n = clamp(t) * 7.9999,
    k = n | 0;
  const a = colours[ink];
  return a[k][c] + (n - k) * (a[k + 1][c] - a[k][c]);
}
export function tone(lum) {
  return 1 - exp(-1.37 * Math.pow(max(0, lum), 0.64));
}
