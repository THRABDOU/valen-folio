import { project, seeded } from "./orbits.js";
const { cos, sin, PI, min, max, exp, abs } = Math;
const rand = seeded(1199);
const tau = 2 * PI;
const streams = Array.from({ length: 1100 }, () => {
  const r = 1.5 + rand() ** 1.65 * 3.35;
  return {
    r,
    a: rand() * tau,
    speed: 1.22 / r ** 1.5,
    arc: 0.035 + 0.72 * rand() ** 2,
    z: (rand() - 0.5) * 0.068,
    phase: rand() * tau,
    hot: rand() ** 4,
    band: rand() < 0.18,
    flare: rand() < 0.085,
  };
});
const point = { x: 0, y: 0 };
export function threads(canvas) {
  const c = canvas.getContext("2d");
  let count, scale;
  return {
    resize(size, level, aspect) {
      canvas.width = size;
      canvas.height = Math.round(size / aspect);
      c.globalCompositeOperation = "lighter";
      count = [280, 650, 1100][level];
    },
    draw(s, tilt, radius) {
      const { t, ink, x, y, reach, age } = s;
      scale = canvas.width * radius;
      c.resetTransform();
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
      c.rotate(tilt);
      const dye = `rgb(${Math.round(12 + 243 * ink)},${Math.round(182 - 128 * ink)},${Math.round(252 - 222 * ink)})`;
      const ice = `rgb(${Math.round(135 + 120 * ink)},${Math.round(250 - 58 * ink)},${Math.round(255 - 132 * ink)})`;
      const flash = (1 - exp(-20 * age)) * exp(-2.6 * age);
      const warp = s.boost;
      const flareFront = 1.37 + age * 2.15;
      const clock = t + warp;
      const glow = (x, y, r, opacity) => {
        if (opacity < 0.002) return;
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, ice);
        g.addColorStop(0.21, dye);
        g.addColorStop(1, "transparent");
        c.globalAlpha = min(1, opacity);
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      };
      // Shift the beamed hotspot over the approaching side.
      glow(
        -1.63 + 0.26 * sin(t * 0.47),
        -0.025,
        0.72,
        0.09 + 0.045 * cos(t * 0.97) + flash * 0.4,
      );
      if (reach > 0.02) {
        const theta = Math.atan2(y, x);
        glow(cos(theta) * 1.06, sin(theta) * 1.06, 0.44, 0.19 * reach);
      }
      for (let i = 0; i < count; i++) {
        const f = streams[i];
        const phase = f.phase + t * 0.9;
        const a = (f.a + clock * f.speed + f.speed * 0.11 * sin(phase)) % tau;
        const lift = 0.023 * sin(phase + f.z * 80);
        const r = f.r + lift;
        const front = exp(-((r - flareFront) ** 2) * 21);
        const z = f.z * (1 + 0.36 * sin(a * 5 + phase));
        const tail = f.arc * (1 + 0.4 * flash);
        const gain =
          (0.14 + 0.86 * f.hot) *
          (0.61 + 0.37 * cos(phase)) *
          (1 - 0.47 * cos(a)) *
          (1.18 - r * 0.19);
        const steps = 6 + Math.floor(22 * tail);
        // Each visible trail follows an orbit. Split arcs exactly at the
        // equator so the secondary image never cuts across the shadow.
        c.beginPath();
        let previous = -1;
        for (let j = 0; j <= steps; j++) {
          const b = a - tail * (1 - j / steps),
            u = sin(b);
          const side = f.band ? 2 : u < 0 ? 0 : 1;
          if (side === 2 && u < 0) {
            previous = -1;
            continue;
          }
          const radius =
            r + 0.027 * sin(8 * b + phase) + 0.01 * sin(22 * b + t * 0.9);
          project(radius, b, side, point);
          const px = point.x,
            py =
              point.y +
              z * (0.88 + 0.17 * sin(7 * b + phase)) * (side === 2 ? 0.22 : 1);
          if (previous !== side) c.moveTo(px, py);
          else c.lineTo(px, py);
          previous = side;
        }
        if (previous < 0) continue;
        const lit =
          1 +
          front * 4 +
          flash * 0.6 +
          reach * 1.3 * exp(-((x - point.x) ** 2 + (y - point.y) ** 2) * 2);
        c.strokeStyle = f.flare ? ice : dye;
        c.lineWidth = (0.42 + 0.67 * f.hot + 0.54 * front) / scale;
        c.globalAlpha = min(0.94, gain * lit * (f.flare ? 0.98 : 0.79));
        c.stroke();
        if (f.flare) {
          c.fillStyle = ice;
          c.fillRect(
            point.x,
            point.y + (f.band ? 0.2 : 1) * z,
            1.35 / scale,
            1.35 / scale,
          );
        }
      }
      // A caustic winds along the narrow photon orbit after a pulse.
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + clock * (0.41 + i * 0.08) + 1.1 * warp;
        const b = 1 + 0.014 * i;
        c.beginPath();
        c.arc(0, 0, b, a - 0.48, a + 0.09);
        c.strokeStyle = ice;
        c.globalAlpha = 0.08 + 0.065 * cos(t + i) + 0.42 * flash;
        c.lineWidth = (0.86 + flash * 1.4) / scale;
        c.stroke();
        glow(
          b * cos(a),
          b * sin(a),
          0.18 + flash * 0.27,
          0.086 + 0.058 * sin(t * 1.3 + i) + 0.43 * flash,
        );
      }
    },
  };
}
