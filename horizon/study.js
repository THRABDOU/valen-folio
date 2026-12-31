import { surface } from "./gl.js";
import { plane, unpack } from "./thread.js";
import { geodesics } from "./orbits.js";

function mount() {
  const hole = document.querySelector("#hole"),
    plasma = document.querySelector("#plasma"),
    film = document.querySelector("#threads");
  const field = hole.querySelector(".field");
  let tilt = -0.225,
    radius = 0.208;
  const toggle = document.querySelector("#motion"),
    ink = document.querySelector("#ink");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const s = { t: 0, age: 5, boost: 0, px: 0, py: 0, reach: 0, ink: 0 };
  const goal = { px: 0, py: 0, reach: 0, ink: 0 };
  const controller = new AbortController();
  const on = (el, event, fn) =>
    el.addEventListener(event, fn, { signal: controller.signal });
  const ctx = film.getContext("2d", { alpha: false });
  let live = null,
    running = !reduced.matches,
    visible = false,
    frame = 0,
    last = 0,
    disposed = false;
  let hold = 0,
    level = navigator.hardwareConcurrency <= 4 ? 1 : 2;
  let n = 0,
    began = 0,
    lowRate = false,
    restTimer,
    flashTimer;
  const mode = new URLSearchParams(location.search);
  const gl = mode.has("canvas")
    ? null
    : plasma.getContext("webgl2", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
      });
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  const software =
    info &&
    /swiftshader|llvmpipe|software rasterizer|basic render driver/i.test(
      gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
    );
  const useGL = gl && (!software || mode.has("webgl"));
  const sky = new Image(),
    gas = new Image();
  let data,
    stars,
    table,
    cpu,
    pixels,
    generation = 0,
    ready = false,
    build = 0;
  let baseAngle = -0.225;
  if (!useGL) level = software ? 0 : 1;
  function resize() {
    if (!ready || disposed) return;
    const aspect = hole.clientWidth / hole.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    const cap = (live ? [900000, 1650000, 3200000] : [480000, 750000, 1400000])[
      level
    ];
    const w = Math.round(
      Math.min(hole.clientWidth * dpr, Math.sqrt(cap * aspect)),
    );
    const h = Math.round(w / aspect);
    if (!(w && h)) return;
    radius = field.clientWidth / hole.clientWidth / 10;
    baseAngle = -0.225 - 0.42 * Math.max(0, Math.min(1, (1.15 - aspect) * 1.7));
    tilt = baseAngle;
    n = 0;
    hold = performance.now() + 1200;
    const ticket = ++generation;
    cancelAnimationFrame(build);
    if (live) {
      live.resize(w, h);
      schedule();
      return;
    }
    data ??= unpack(gas);
    stars ??= unpack(sky);
    const next = ctx.createImageData(w, h);
    const model = plane(
      w,
      h,
      w * radius,
      tilt,
      data,
      stars,
      sky.naturalWidth,
      sky.naturalHeight,
      table,
      new Uint32Array(next.data.buffer),
    );
    let row = 0;
    // Bound lens construction. Leave the previous frame on screen until
    // the last row is ready, including while switching to software.
    function batch() {
      if (disposed || generation !== ticket) return;
      const stop = performance.now() + 10;
      do {
        model.integrate(row, Math.min(h, row + 8));
        row += 8;
      } while (row < h && performance.now() < stop);
      if (row < h) {
        build = requestAnimationFrame(batch);
        return;
      }
      cpu = model;
      pixels = next;
      film.width = w;
      film.height = h;
      hold = performance.now() + 600;
      sync();
    }
    batch();
  }
  function init() {
    if (disposed || !ready) return;
    if (useGL && !gl.isContextLost()) {
      try {
        live = surface(gl, gas, sky, table);
      } catch (error) {
        console.warn("Using Canvas", error);
      }
    }
    resize();
  }
  on(plasma, "webglcontextlost", (e) => {
    e.preventDefault();
    live = null;
    plasma.hidden = true;
    field.style.visibility = "visible";
    resize();
  });
  on(plasma, "webglcontextrestored", init);
  gas.src = "gas.webp";
  sky.src = "sky.webp";
  Promise.all([gas.decode(), sky.decode()])
    .then(() => {
      if (disposed) return;
      table = geodesics();
      ready = true;
      init();
    })
    .catch(console.error);
  function render() {
    s.burst = (1 - Math.exp(-16 * s.age)) * Math.exp(-2.2 * s.age);
    s.x = s.px * Math.cos(baseAngle) + s.py * Math.sin(baseAngle);
    s.y = s.py * Math.cos(baseAngle) - s.px * Math.sin(baseAngle);
    if (live) {
      tilt = baseAngle + 0.012 * Math.sin(0.31 * s.t) + 0.024 * s.reach * s.x;
      live.draw(s, tilt, radius * (1 + 0.022 * s.burst));
      plasma.hidden = false;
      film.hidden = true;
      field.style.visibility = "hidden";
    } else if (cpu) {
      cpu.draw(s);
      ctx.putImageData(pixels, 0, 0);
      film.hidden = false;
      field.style.visibility = "hidden";
    }
  }
  function schedule() {
    if ((cpu || live) && !frame && visible && !document.hidden && !disposed)
      frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = last = n = 0;
    schedule();
  }
  function tick(now) {
    frame = 0;
    if (!running) {
      s.ink = goal.ink;
      render();
      return;
    }
    if (last && lowRate && now - last < 31) {
      schedule();
      return;
    }
    const dt = last ? Math.min(0.095, (now - last) / 1000) : 0;
    last = now;
    s.t += dt;
    s.boost += 0.38 * (Math.exp(-3 * s.age) - Math.exp(-3 * (s.age + dt)));
    s.age += dt;
    for (const k of ["px", "py", "reach", "ink"]) {
      const rate = k === "ink" ? 4.6 : k === "reach" ? 6 : 8;
      s[k] += (goal[k] - s[k]) * (1 - Math.exp(-dt * rate));
      if (Math.abs(goal[k] - s[k]) < 0.0002) s[k] = goal[k];
    }
    render();
    // Ignore warm-up and isolated dropped frames. Back off geometry first,
    // then cap slow systems at 30 Hz without changing animation speed.
    if (now > hold) {
      if (!n) began = now;
      if (++n === 32) {
        const ms = (now - began) / 31;
        n = 0;
        if (ms > 24 && level > 0) {
          level--;
          resize();
          hold = now + 800;
        } else if (ms > 29 && level === 0 && live) lowRate = true;
        else if (ms < 17.5 && level < (live ? 2 : 1) && !lowRate) {
          level++;
          resize();
          hold = now + 6000;
        }
      }
    }
    schedule();
  }
  function motion(active) {
    running = active;
    toggle.querySelector("span").textContent = running ? "Pause" : "Play";
    toggle.setAttribute("aria-label", running ? "Pause motion" : "Play motion");
    toggle
      .querySelector("path")
      .setAttribute("d", running ? "M5 2v12m6-12v12" : "M4 2.5L13 8 4 13.5Z");
    sync();
  }
  function point(e) {
    if (!running || !e.isPrimary) return;
    const r = hole.getBoundingClientRect();
    const unit = radius * r.width;
    const px = (e.clientX - r.left - r.width / 2) / unit,
      py = (e.clientY - r.top - r.height / 2) / unit;
    goal.px = px;
    goal.py = py;
    goal.reach = Math.min(1, Math.max(0, 4.3 - Math.hypot(px, py)));
  }
  function release() {
    goal.reach = 0;
  }
  on(hole, "pointermove", point);
  on(hole, "pointerdown", (e) => {
    clearTimeout(restTimer);
    point(e);
  });
  on(hole, "pointerleave", (e) => {
    if (e.pointerType === "mouse") release();
  });
  on(hole, "pointerup", (e) => {
    if (e.pointerType !== "mouse") restTimer = setTimeout(release, 520);
  });
  on(hole, "pointercancel", release);
  on(hole, "click", () => {
    if (running) {
      s.age = 0;
      return;
    }
    // Static feedback while paused or under reduced motion.
    const old = s.age;
    s.age = 0.19;
    render();
    s.age = old;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(schedule, 240);
  });
  on(ink, "click", () => {
    goal.ink = 1 - goal.ink;
    ink.setAttribute("aria-pressed", String(Boolean(goal.ink)));

    schedule();
  });
  on(toggle, "click", () => motion(!running));
  on(reduced, "change", () => motion(!reduced.matches));
  on(document, "visibilitychange", sync);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const ro = new ResizeObserver(resize);
  io.observe(hole);
  ro.observe(hole);

  document.querySelector("#hint span").textContent = matchMedia(
    "(pointer:coarse)",
  ).matches
    ? "Tap"
    : "Click";
  motion(running);
  return () => {
    disposed = true;
    controller.abort();
    io.disconnect();
    ro.disconnect();
    clearTimeout(restTimer);
    clearTimeout(flashTimer);
    cancelAnimationFrame(frame);
    cancelAnimationFrame(build);
    live?.dispose();
    film.width = plasma.width = 0;
  };
}
const dispose = mount();
window.addEventListener("pagehide", (e) => {
  if (!e.persisted) dispose();
});
