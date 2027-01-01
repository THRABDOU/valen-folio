import { useEffect, useRef } from "react";
// One shared clock. When two chapters share the viewport, animate the
// larger one and keep the other on its last still frame.
const fields = new Set();
let frame;
function run(now) {
  frame = 0;
  if (document.hidden) return;
  let active;
  for (const f of fields)
    if (f.play && f.ratio > 0 && (!active || f.ratio > active.ratio))
      active = f;
  if (!active) return;
  if (now - active.last > 31) {
    active.time += Math.min(60, now - active.last) * 0.001 * active.speed;
    active.last = now;
    active.paint();
  }
  frame = requestAnimationFrame(run);
}
function wake() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(run);
}
export default function Atmosphere({ kind, moving, speed = 1 }) {
  const ref = useRef();
  const field = useRef();
  useEffect(() => {
    if (kind === "paper") return;
    const el = ref.current,
      host = el.parentElement,
      c = el.getContext("2d");
    let w,
      h,
      x = 0.5,
      y = 0.5,
      gx = x,
      gy = y;
    const f = { ratio: 0, time: 0, last: 0, play: false, speed: 1, paint };
    field.current = f;
    const { sin, cos, PI } = Math;
    function paint() {
      const t = f.time;
      x += (gx - x) * 0.09;
      y += (gy - y) * 0.09;
      c.clearRect(0, 0, w, h);
      if (kind === "optical" || kind === "return") {
        const home = kind === "return";
        c.save();
        c.translate(
          w * (home ? 0.5 : w > h ? 0.275 : 0.5) + 32 * (x - 0.5),
          h * (home ? 0.68 : w > h ? 0.5 : 0.31) + 18 * (y - 0.5),
        );
        const size = Math.min(w * 0.94, h * 0.61);
        for (let j = 0; j < 2; j++) {
          c.strokeStyle = home ? "#47cfff66" : j ? "#58dfff99" : "#0783ffe0";
          c.lineWidth = home ? 0.65 : 1;
          for (let i = 0; i < 100; i++) {
            const a = ((i + t * 2) % 100) / 100,
              r = size * (0.2 + 0.8 * a);
            c.globalAlpha = Math.sin(a * PI) ** 1.3;
            c.beginPath();
            c.ellipse(
              j * size * 0.064 * sin(t * 0.49 + a * 5),
              0,
              r,
              r * (0.96 + j * 0.052 * cos(t * 0.62 + a * 4)),
              a * 0.9 + t * 0.085,
              0,
              PI * 2,
            );
            c.stroke();
          }
        }
        c.restore();
      } else {
        const rain = kind === "rain",
          line = h * 0.8;
        for (let i = 1; i <= 320; i++) {
          const z = 0.5 + 0.5 * sin(i * 31),
            p = ((i * 0.61803399) % 1) * w;
          const a =
            (Math.abs(sin(i * 12.9898) * 43758.5453) +
              t * (rain ? 0.43 : 0.043) * (0.65 + z)) %
            1;
          const dx = (x - 0.5) * 90 * z;
          c.globalAlpha = (0.07 + z * 0.65) * sin(a * PI);
          c.beginPath();
          if (rain) {
            const u = p + dx - a * 33,
              v = a * line;
            c.strokeStyle = "#9ce6cf";
            c.lineWidth = 0.35 + z * 0.55;
            c.moveTo(u, v);
            c.lineTo(u - 1, v + 4 + z * 19);
            if (i % 3 === 0) {
              const q = line + h * 0.2 * z;
              c.moveTo(u, q);
              c.lineTo(u + sin(i + t * 3) * 34 * z, q + 0.6);
            }
          } else {
            const u = p + dx + 25 * sin(t + i + a * 7),
              v = h * (1 - a);
            c.strokeStyle = i % 4 ? "#ff6430" : "#ffd7ab";
            c.lineWidth = 0.4 + z * z * 2;
            c.moveTo(u, v);
            c.lineTo(u + sin(i + t) * 2, v + z ** 5 * 8);
          }
          c.stroke();
        }
        c.globalAlpha = 0.38;
        const px = w * (rain ? 0.7 : 0.48),
          py = h * (rain ? 0.8 : 1) + 22 * (y - 0.5);
        const g = c.createRadialGradient(px, py, 0, px, py, w * 0.44);
        g.addColorStop(0, rain ? "#00c493" : "#ff3504");
        g.addColorStop(1, "transparent");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        if (!rain) {
          c.lineWidth = 0.75;
          c.strokeStyle = "#ff845250";
          for (let i = 0; i < 24; i++) {
            const v = h * 0.78 + sin(t + i * 0.09) * 18 + i * 2;
            c.beginPath();
            c.moveTo(0, v);
            c.bezierCurveTo(
              w * 0.24,
              v + sin(t + i * 0.1) * 60,
              w * 0.65,
              v - 60,
              w,
              v - 100,
            );
            c.stroke();
          }
        }
      }
      c.globalAlpha = 1;
    }
    function size() {
      w = el.clientWidth;
      h = el.clientHeight;
      if (!w || !h) return;
      const d = Math.min(1.5, devicePixelRatio, Math.sqrt(1500000 / (w * h)));
      el.width = w * d;
      el.height = h * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      paint();
    }
    function move(e) {
      const r = host.getBoundingClientRect();
      gx = (e.clientX - r.left) / w;
      gy = (e.clientY - r.top) / h;
    }
    const ro = new ResizeObserver(size),
      io = new IntersectionObserver(
        ([e]) => {
          f.ratio = e.intersectionRatio;
          if (e.isIntersecting && e.intersectionRatio >= 0.001) {
            ro.observe(el);
            fields.add(f);
          } else {
            ro.disconnect();
            fields.delete(f);
          }
          wake();
        },
        { threshold: [0.001, 0.1, 0.3, 0.5, 0.7, 0.9] },
      );
    io.observe(el);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerdown", move);
    document.addEventListener("visibilitychange", wake);
    return () => {
      io.disconnect();
      ro.disconnect();
      fields.delete(f);
      field.current = null;
      wake();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerdown", move);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [kind]);
  // A temporary pause (including opening a piece) preserves phase and pointer.
  useEffect(() => {
    const f = field.current;
    if (!f) return;
    f.play = moving;
    f.speed = speed;
    wake();
  }, [kind, moving, speed]);
  if (kind === "paper") return null;
  return <canvas ref={ref} className="weather" aria-hidden />;
}
