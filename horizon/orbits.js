// Artistic lens model, camera looking across the equatorial plane.
// All distances are in units of the apparent shadow radius.
export const width = 10,
  height = 4.75;
export function project(r, a, layer, out) {
  const u = Math.cos(a),
    v = Math.sin(a);
  if (layer === 2) {
    // A second image of the disk curls around the lower rim.
    const b = 1.021 + (0.042 + 0.107 * (r - 1.5)) * v * v;
    out.x = u * b;
    out.y = v * b;
  } else {
    const x = r * u;
    const bend =
      (1.035 + 0.094 * (r - 1.5)) / (1 + 0.215 * x * x + 0.315 * x * x * x * x);
    out.x = x;
    out.y = v * (r * 0.13 + (layer === 0 ? bend : 0.032 / (1 + x * x)));
  }
  return out;
}
export function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
