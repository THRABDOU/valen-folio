import { surface } from "./gl.js";
import { threads } from "./thread.js";

function mount() {
  const eye = document.querySelector("#eye"),
    tissue = document.querySelector("#tissue"),
    film = document.querySelector("#threads");
  const blue = eye.querySelector("img"),
    red = document.querySelector("#red");
  const toggle = document.querySelector("#motion"),
    ink = document.querySelector("#ink");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const s = { t: 0, age: 5, x: 0, y: 0, reach: 0, ink: 0 };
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
    : tissue.getContext("webgl2", {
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
  const core = document.createElement("span");
  core.className = "core";
  const deep = blue.cloneNode(),
    warm = red.cloneNode();
  warm.removeAttribute("id");
  core.append(deep, warm);
  eye.insertBefore(core, tissue);
  const atlas = new Image();
  if (!useGL) level = 1;
  function resize() {
    const size = Math.min(
      [660, 1000, 1600][level],
      Math.round(
        eye.clientWidth *
          Math.min(devicePixelRatio, 2) *
          [0.78, 1, 1.25][level],
      ),
    );
    if (size < 1) return;
    wisps.resize(size, level);
    live?.resize(size, level);
    n = 0;
    schedule();
  }
  function init() {
    if (disposed || !gl || !atlas.naturalWidth || gl.isContextLost()) return;
    try {
      live = surface(gl, atlas);
      resize();
    } catch (error) {
      console.warn("Using Canvas illustration", error);
      live = null;
      schedule();
    }
  }
  on(tissue, "webglcontextlost", (e) => {
    e.preventDefault();
    live = null;
    tissue.hidden = true;
    blue.hidden = false;
    loadRed();
    schedule();
  });
  on(tissue, "webglcontextrestored", init);
  if (useGL) {
    on(atlas, "load", init);
    atlas.src = "fibres.webp";
  }
  function loadRed() {
    if (!red.hasAttribute("src") && (goal.ink || s.ink))
      warm.src = red.src = "vermilion.webp";
  }
  on(red, "load", schedule);
  function render() {
    core.hidden = Boolean(live);
    if (live) {
      live.draw(s);
      tissue.hidden = false;
      blue.hidden = red.hidden = true;
    } else {
      loadRed();
      warm.hidden = red.hidden = !red.naturalWidth || s.ink === 0;
      deep.hidden = blue.hidden = !!red.naturalWidth && s.ink === 1;
      warm.style.opacity = red.style.opacity = s.ink;
      // Split the cached tissue at its dark groove. The inner muscle
      // leads the wall, and the procedural filaments bridge the two.
      const dilation =
        1 +
        (0.016 * Math.sin(s.t * 1.32) +
          0.012 * Math.sin(0.71 * s.t + 1.1) +
          0.004 * Math.sin(2.33 * s.t) -
          0.116 *
            Math.exp(-2.8 * s.age) *
            (1 - Math.exp(-17 * s.age)) *
            (1 + 0.24 * Math.sin(9 * s.age))) /
          0.299;
      core.style.transform = `translate(${s.x * s.reach * 4.5}%,${s.y * s.reach * 4.5}%) scale(${dilation})`;
      const delay = Math.max(0, s.age - 0.075);
      const scale =
        1 +
        0.009 * Math.sin(s.t * 1.32 - 0.2) -
        0.052 * Math.exp(-3 * delay) * (1 - Math.exp(-16 * delay));
      red.style.transform =
        blue.style.transform = `translate(${s.x * s.reach * 1.1}%,${s.y * s.reach * 1.1}%) scale(${scale})`;
    }
    wisps.draw(s, !live);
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
    const r = eye.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width - 0.5) * 2.64,
      y = ((e.clientY - r.top) / r.height - 0.5) * 2.64;
    const d = Math.hypot(x, y);
    goal.x = x / Math.max(1, d);
    goal.y = y / Math.max(1, d);
    goal.reach = Math.min(1, Math.max(0, (1.36 - d) * 3));
  }
  function release() {
    goal.reach = 0;
  }
  on(eye, "pointermove", point);
  on(eye, "pointerdown", (e) => {
    clearTimeout(restTimer);
    point(e);
  });
  on(eye, "pointerleave", (e) => {
    if (e.pointerType === "mouse") release();
  });
  on(eye, "pointerup", (e) => {
    if (e.pointerType !== "mouse") restTimer = setTimeout(release, 520);
  });
  on(eye, "pointercancel", release);
  on(eye, "click", () => {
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
  io.observe(eye);
  ro.observe(eye);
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
    film.width = tissue.width = 0;
  };
}
const dispose = mount();
window.addEventListener("pagehide", (e) => {
  if (!e.persisted) dispose();
});
