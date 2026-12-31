// Surface filaments are evaluated individually every frame. This layer
// stays alive in the Canvas-only version, including the travelling sparks.
const { sin, cos, exp, PI, max, min } = Math;
const tau = 2 * PI;
function shock(t) {
  t = max(0, t);
  return (1 - exp(-17 * t)) * exp(-2.8 * t) * (1 + 0.24 * sin(9 * t));
}
const strands = Array.from({ length: 640 }, (_, i) => {
  const a = i * 2.3999632,
    speed = 0.56 + 0.31 * cos(i * 53);
  return {
    a,
    speed,
    x: cos(a),
    y: sin(a),
    phase: i * 13.93,
    frequency: 6 + 3 * cos(i * 4),
    length: 0.32 + 0.31 * sin(i * 21.7),
    gain: 0.5 + 0.5 * cos(2 * a - 1.53),
  };
});
export function threads(canvas) {
  const c = canvas.getContext("2d");
  let count, scale;
  return {
    resize(size, level) {
      canvas.width = canvas.height = size;
      scale = size / 2.64;
      c.setTransform(scale, 0, 0, scale, size / 2, size / 2);
      c.globalCompositeOperation = "lighter";
      count = [168, 350, 640][level];
    },
    draw(s, fallback) {
      const { t, ink, x, y, reach, age } = s;
      const pc = shock(age),
        swell =
          0.016 * sin(t * 1.32) +
          0.012 * sin(0.71 * t + 1.1) +
          0.004 * sin(2.33 * t);
      const pupil = 0.299 + swell - 0.116 * pc;
      c.clearRect(-1.4, -1.4, 2.8, 2.8);
      const hue = `rgb(${Math.round(50 + 205 * ink)},${Math.round(215 - 138 * ink)},${Math.round(255 - 211 * ink)})`;
      const ice = `rgb(${Math.round(164 + 91 * ink)},${Math.round(252 - 65 * ink)},${Math.round(255 - 119 * ink)})`;
      c.save();
      c.translate(0.05 * x * reach, 0.05 * y * reach);
      if (fallback) {
        const ripple = 0.3 + age * 0.97;
        const glow = (cx, cy, r, inner, power) => {
          const g = c.createRadialGradient(cx, cy, inner, cx, cy, r);
          g.addColorStop(0, "transparent");
          g.addColorStop(0.5, hue);
          g.addColorStop(1, "transparent");
          c.globalAlpha = power;
          c.fillStyle = g;
          c.fillRect(cx - r, cy - r, 2 * r, 2 * r);
        };
        if (age < 1) glow(0, 0, ripple + 0.09, ripple - 0.09, 0.19 * (1 - age));
        if (reach > 0.02) {
          const distance = max(0.001, Math.hypot(x, y));
          const m = max(0.5, distance) / distance;
          if (distance > 0.02)
            glow(x * m, y * m, 0.29, 0, 0.18 * reach * min(1, distance * 3));
        }
        for (let k = 0; k < 4; k++) {
          const a = k * PI * 0.5 + 0.7 + 0.21 * cos(0.63 * t + k);
          const r = 0.61 + 0.15 * sin(0.97 * t + 4 * k);
          glow(
            cos(a) * r,
            sin(a) * r,
            0.23,
            0,
            0.048 + 0.035 * sin(t * 1.2 + k * 7),
          );
        }
        glow(0, 0, pupil + 0.09, pupil - 0.06, 0.02 + 0.17 * pc);
      }
      for (let i = 0; i < count; i++) {
        const f = strands[i],
          w = t * f.speed + f.phase;
        const directional = max(0, f.x * x + f.y * y);
        const hand = reach * directional ** 8;
        const loose = i % 5 === 0,
          base = loose
            ? 0.68 + 0.08 * cos(f.phase)
            : pupil + 0.009 + 0.016 * cos(f.phase);
        const length = loose
          ? 0.2 + 0.245 * absSin(i)
          : 0.19 + f.length + (fallback ? 0.1 : 0);
        const bending = (loose ? 0.07 : 0.028) + 0.012 * hand;
        const seed = sin(w) * 0.006;
        const drift = (t * (0.12 + 0.045 * cos(f.phase)) + i * 0.381966) % 1;
        const lit = drift < 0.105 && i % 3 === 0;
        const bright = (0.08 + f.gain * 0.125) * (0.7 + 0.28 * sin(w) + hand);
        const start = lit ? max(0, drift * 10 - 0.15) : 0,
          end = lit ? min(1, drift * 10) : 1;
        const steps = lit ? 6 : 16;
        c.beginPath();
        let px, py;
        for (let j = 0; j <= steps; j++) {
          const u = start + (j / steps) * (end - start);
          const r = base + length * u;
          const b =
            seed +
            u *
              (bending * sin(f.frequency * u - w) +
                0.013 * sin(u * 14 + f.phase + 0.37 * t));
          px = f.x * r - f.y * b;
          py = f.y * r + f.x * b;
          c.lineTo(px, py);
        }
        c.globalAlpha = lit
          ? 0.49 * sin((drift * PI) / 0.105)
          : min(0.75, bright * (loose ? 0.31 : 1) * (fallback ? 1.4 : 0.78));
        c.strokeStyle = lit ? ice : hue;
        c.lineWidth = (lit ? 0.97 : 0.58) / scale;
        c.stroke();
        if (lit) {
          c.fillStyle = ice;
          c.fillRect(px, py, 1.6 / scale, 1.6 / scale);
        }
        const mote = 0.48 + absSin(i) * 0.66 + 0.025 * sin(w * 0.7);
        c.globalAlpha = 0.42 * absSin(i * 7.1) * (0.55 + 0.45 * cos(1.45 * w));
        c.fillStyle = ice;
        c.fillRect(
          f.x * mote + seed,
          f.y * mote - seed,
          1.2 / scale,
          1.2 / scale,
        );
      }
      c.restore();
    },
  };
}
function absSin(i) {
  return Math.abs(sin(i * 16.761));
}
