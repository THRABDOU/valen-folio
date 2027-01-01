// With preview.mjs running, set IKE_BROWSER to a Chromium executable.
// Captures stay in the ignored review directory.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";
const browser = await chromium.launch({
  executablePath: process.env.IKE_BROWSER,
});
const base = "http://127.0.0.1:4286/";
const output = ".review/horizon/";
await mkdir(output, { recursive: true });
const errors = [];
const sizes = [
  [360, 740],
  [390, 844],
  [430, 932],
  [844, 390],
  [768, 1024],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
];
async function inspect([width, height], query = "") {
  const touch = width < 900,
    deviceScaleFactor = touch ? 2 : 1;
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: touch,
    hasTouch: touch,
    deviceScaleFactor,
  });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    window.stats = { cls: 0, frames: 0, lcp: 0 };
    for (const type of ["layout-shift", "largest-contentful-paint"]) {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (type === "layout-shift") {
            if (!e.hadRecentInput) stats.cls += e.value;
          } else stats.lcp = e.startTime;
        }
      }).observe({ type, buffered: true });
    }
    for (const [type, key] of [
      [CanvasRenderingContext2D, "putImageData"],
      [WebGL2RenderingContext, "drawArrays"],
    ]) {
      const draw = type.prototype[key];
      type.prototype[key] = function (...args) {
        stats.frames++;
        return draw.apply(this, args);
      };
    }
  });
  const prefix = output + width + (query || "").replace("?", "-");
  const snap = (name) =>
    p.screenshot({ path: prefix + "-" + name + ".png", scale: "css" });
  await p.goto(base + query);
  await p.evaluate(() => document.fonts.ready);
  if (query === "?webgl")
    await p.locator("#plasma").waitFor({ state: "visible" });
  await p.waitForSelector("canvas:visible");
  await p.waitForTimeout(740);
  const info = await p.evaluate(() => {
    const r = document.querySelector("#hole").getBoundingClientRect();
    return [
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
      Array.from(document.querySelectorAll("button"), (b) =>
        Math.min(b.offsetWidth, b.offsetHeight),
      ),
      Math.round(r.x + r.width / 2),
      Math.round(r.y + r.height / 2),
    ];
  });
  assert.equal(info[0], width);
  assert.equal(info[1], height);
  assert(info[2].every((n) => n >= 44));
  assert.equal(info[3], width / 2);
  assert.equal(info[4], height / 2);
  await snap("cyan");
  const pulse = p.locator("#hole"),
    ink = p.locator("#ink"),
    motion = p.locator("#motion");
  if (touch) await pulse.tap();
  else {
    await p.mouse.move(width * 0.56, height * 0.39);
    await p.mouse.click(width * 0.56, height * 0.39);
  }
  await p.waitForTimeout(140);
  await snap("pulse");
  if (touch) await ink.tap();
  else {
    await ink.focus();
    await p.keyboard.press("Space");
    await ink.blur();
  }
  assert.equal(await ink.getAttribute("aria-pressed"), "true");
  await p.waitForTimeout(900);
  await snap("red");
  if (width === 1440 || width === 390) {
    const perf = await p.evaluate(async () => {
      const start = performance.now(),
        f = stats.frames;
      await new Promise((ok) => setTimeout(ok, 3000));
      return {
        ...stats,
        frames: stats.frames - f,
        ms: Math.round(performance.now() - start),
        resolution: document.querySelector("canvas:not([hidden])").width,
        webgl: !document.querySelector("#plasma").hidden,
        bytes: performance
          .getEntriesByType("resource")
          .reduce((s, r) => s + r.transferSize, 0),
      };
    });
    console.log(width, query, perf);
    await motion.click();
    async function still() {
      await p.waitForTimeout(180);
      const first = await p.evaluate(() => stats.frames);
      await p.waitForTimeout(250);
      assert.equal(await p.evaluate(() => stats.frames), first);
    }
    await still();
    await ink.click();
    await motion.click();
    await p.evaluate(
      () => (document.querySelector("main").style.marginTop = "160vh"),
    );
    await still();
    await p.evaluate(
      () => (document.querySelector("main").style.marginTop = ""),
    );
    await p.waitForTimeout(260);
    const before = await p.evaluate(() => stats.frames);
    await p.waitForTimeout(250);
    assert((await p.evaluate(() => stats.frames)) > before);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await still();
    assert.equal(await motion.getAttribute("aria-label"), "Play motion");
    await pulse.focus();
    await p.keyboard.press("Enter");
    await p.waitForTimeout(360);
    await still();
    if (query === "?webgl") {
      await p.evaluate(() => {
        window.loss = document
          .querySelector("#plasma")
          .getContext("webgl2")
          .getExtension("WEBGL_lose_context");
        loss.loseContext();
      });
      await p.waitForSelector("#threads:visible");
      await p.waitForTimeout(300);
      await p.evaluate(() => loss.restoreContext());
      await p.waitForSelector("#plasma:visible");
    }
  }
  await p.close();
  console.log(width, height, query, "OK");
}
try {
  for (const size of sizes) await inspect(size);
  for (const size of [sizes[1], sizes[6]]) await inspect(size, "?webgl");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
