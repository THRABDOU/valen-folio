import { surface } from "./gl.js";
import { threads } from "./thread.js";

function mount() {
  const hole = document.querySelector("#hole"),
    plasma = document.querySelector("#plasma"),
    film = document.querySelector("#threads");
  const field = hole.querySelector(".field");
  let tilt = -0.23,
    scale = 1;
  const blue = hole.querySelector("img"),
    red = document.querySelector("#red");
  const toggle = document.querySelector("#motion"),
    ink = document.querySelector("#ink");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const s = { t: 0, age: 5, boost: 0, x: 0, y: 0, reach: 0, ink: 0 };
  const goal = { x: 0, y: 0, reach: 0, ink: 0 };
  const controller = new AbortController();
  const on = (el, event, fn) =>
    el.addEventListener(event, fn, { signal: controller.signal });
  const wisps = threads(film);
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
  if (!useGL) level = 1;
  function resize() {
    const size = Math.min(
      [1080, 1620, 2560][level],
      Math.round(
        field.clientWidth *
          Math.min(devicePixelRatio, 2) *
          [0.78, 1, 1.25][level],
      ),
    );
    if (size < 1) return;
    // Keep the live overlay in screen space. Rotating a full-size
    // transparent surface on every frame is expensive in software.
    const aspect = hole.clientWidth / hole.clientHeight;
    const overlay = Math.round(
      Math.min(
        size,
        hole.clientWidth * Math.min(2, devicePixelRatio),
        Math.sqrt([800000, 1350000, 2400000][level] * aspect),
      ),
    );
    wisps.resize(overlay, level, aspect);
    live?.resize(size, level);
    n = 0;
    schedule();
  }
  function init() {
    if (
      disposed ||
      !gl ||
      !blue.naturalWidth ||
      !red.naturalWidth ||
      gl.isContextLost()
    )
      return;
    try {
      live = surface(gl, blue, red);
      resize();
    } catch (error) {
      console.warn("Using Canvas illustration", error);
      live = null;
      schedule();
    }
  }
  on(plasma, "webglcontextlost", (e) => {
    e.preventDefault();
    live = null;
    plasma.hidden = true;
    blue.hidden = false;
    loadRed();
    schedule();
  });
  on(plasma, "webglcontextrestored", init);
  if (useGL) {
    red.src = "vermilion.webp";
    Promise.all([blue.decode(), red.decode()])
      .then(init)
      .catch(() => schedule());
  }
  function loadRed() {
    if (!red.hasAttribute("src") && (goal.ink || s.ink))
      red.src = "vermilion.webp";
  }
  on(red, "load", schedule);
  function render() {
    const aspect = hole.clientWidth / hole.clientHeight;
    const angle =
      -0.225 - 0.42 * Math.max(0, Math.min(1, (1.15 - aspect) * 1.7));
    const flare = (1 - Math.exp(-20 * s.age)) * Math.exp(-2.6 * s.age);
    tilt =
      angle + (live ? 0.009 * Math.sin(0.35 * s.t) : 0) + 0.034 * s.reach * s.x;
    scale =
      1 +
      (flare > 0.003 ? 0.033 * flare : 0) +
      (live ? 0.008 * Math.sin(0.55 * s.t) : 0);
    field.style.transform = `translate(-50%,-50%) rotate(${tilt}rad) scale(${scale})`;
    if (live) {
      live.draw(s);
      plasma.hidden = false;
      blue.hidden = red.hidden = true;
    } else {
      loadRed();
      red.hidden = !red.naturalWidth || s.ink === 0;
      blue.hidden = !!red.naturalWidth && s.ink === 1;
      red.style.opacity = s.ink;
    }
    wisps.draw(s, tilt, (field.clientWidth * scale) / (10 * hole.clientWidth));
  }
  function schedule() {
    if (!frame && visible && !document.hidden && !disposed)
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
    const dt = last ? Math.min(0.08, (now - last) / 1000) : 0;
    last = now;
    s.t += dt;
    s.boost += 0.67 * (Math.exp(-3 * s.age) - Math.exp(-3 * (s.age + dt)));
    s.age += dt;
    for (const k of ["x", "y", "reach", "ink"]) {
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
        } else if (ms > 29 && level === 0) lowRate = true;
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
    const unit = (field.clientWidth * scale) / 10;
    const px = (e.clientX - r.left - r.width / 2) / unit,
      py = (e.clientY - r.top - r.height / 2) / unit;
    goal.x = px * Math.cos(tilt) + py * Math.sin(tilt);
    goal.y = py * Math.cos(tilt) - px * Math.sin(tilt);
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
    if (!live) loadRed();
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
  ro.observe(field);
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
    live?.dispose();
    film.width = plasma.width = 0;
  };
}
const dispose = mount();
window.addEventListener("pagehide", (e) => {
  if (!e.persisted) dispose();
});
