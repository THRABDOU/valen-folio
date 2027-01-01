// Run against the production build with a fresh mobile context. Timings are
// observations. Size, layout shifts, stalled playback and hidden draws fail CI.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.IKE_BROWSER });
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    viewport: { width: 390, height: 844 },
  });
  const client = await page.context().newCDPSession(page);
  await client.send("Network.enable");
  await client.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 100,
    downloadThroughput: 200000,
    uploadThroughput: 100000,
  });
  await page.addInitScript(() => {
    window.metrics = { lcp: 0, cls: 0, frames: 0 };
    for (const type of ["largest-contentful-paint", "layout-shift"])
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          if (type === "layout-shift") {
            if (!e.hadRecentInput) metrics.cls += e.value;
          } else metrics.lcp = e.startTime;
      }).observe({ type, buffered: true });
    const ctx = CanvasRenderingContext2D.prototype,
      draw = ctx.putImageData;
    ctx.putImageData = function (...args) {
      if (this.canvas.id === "threads") {
        metrics.first ??= Math.round(performance.now());
        metrics.frames++;
      }
      return draw.apply(this, args);
    };
  });
  await page.goto(
    "http://127.0.0.1:" + server.httpServer.address().port + "/?canvas",
  );
  await page.waitForFunction(() => window.metrics.frames > 1);
  const samples = await page.evaluate(async () => {
    const samples = [];
    for (let n = 0; n < 6; n++) {
      const start = metrics.frames;
      await new Promise((resolve) => setTimeout(resolve, 5000));
      samples.push(metrics.frames - start);
    }
    return samples;
  });
  const summary = await page.evaluate(() => {
    const r = performance.getEntriesByType("resource");
    return {
      ...metrics,
      bytes: r.reduce((n, e) => n + e.transferSize, 0),
      masters: r.filter((e) => e.name.includes("/artworks/")).length,
    };
  });
  console.log(
    "390x844, 1.6 Mbps, 100 ms latency",
    summary,
    "Canvas submissions per 5 s",
    samples,
  );
  assert.equal(summary.masters, 0);
  assert(
    summary.bytes > 0 && summary.bytes < 450000,
    "Initial resource budget exceeded",
  );
  assert(
    summary.cls < 0.1 && summary.lcp > 0,
    "Unexpected layout shift or missing paint",
  );
  assert(
    samples.every((n) => n > 1),
    "Animation stalled",
  );
  await page.locator("#motion").click();
  await page.waitForTimeout(500);
  const paused = await page.evaluate(() => metrics.frames);
  await page.waitForTimeout(1000);
  assert.equal(
    await page.evaluate(() => metrics.frames),
    paused,
    "Paused animation is still drawing",
  );
} finally {
  await browser?.close();
  await server.close();
}
