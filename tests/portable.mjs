import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import data from "../src/data.json" with { type: "json" };

const file = ".review/IKE-Portfolio.html";
const html = readFileSync(file, "utf8");
const embedded = JSON.parse(
  html.match(/id="embedded-images">([^<]+)<\/script>/)[1],
);
const active = new Set([
  ...data.artworks.flatMap((a) => [a.imageUrl, ...(a.gallery || [])]),
  ...(data.meta.cover ? [data.meta.cover] : []),
]);
const allowed = new Set(active);
for (const path of active)
  for (const thumb of Object.values(data.media[path].thumbs))
    allowed.add(thumb);
assert.deepEqual(new Set(Object.keys(embedded)), allowed);
for (const path of allowed) {
  const bytes = Buffer.from(embedded[path].split(",")[1], "base64");
  assert(bytes.equals(readFileSync("public" + path)), "Changed file " + path);
}
console.log(allowed.size, "embedded files match the active collection");

const browser = await chromium.launch({
  executablePath: process.env.IKE_BROWSER,
});
try {
  for (const mobile of [true, false]) {
    const page = await browser.newPage({
      offline: true,
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: "reduce",
    });
    const problems = [];
    page.setDefaultTimeout(15000);
    await page.addInitScript((touch) => {
      const proto = touch
        ? CanvasRenderingContext2D.prototype
        : WebGL2RenderingContext.prototype;
      const method = touch ? "putImageData" : "drawArrays";
      const draw = proto[method];
      window.diskDraws = 0;
      proto[method] = function (...args) {
        if (this.canvas.closest("#hole")) window.diskDraws++;
        return draw.apply(this, args);
      };
    }, mobile);
    page.on("pageerror", (e) => problems.push(e.message));
    page.on("request", (req) => {
      // The embedded Vite worker loads from a local blob in the file's origin.
      if (
        req.resourceType() !== "document" &&
        !/^(data:|blob:null\/)/.test(req.url())
      )
        problems.push(req.url().slice(0, 120));
    });
    await page.goto(pathToFileURL(file).href + (mobile ? "?canvas" : "?webgl"));
    if (!data.meta.cover) {
      await page.locator(mobile ? "#threads" : "#plasma").waitFor();
      const ink = page.locator("#ink");
      const before = await ink.getAttribute("aria-pressed");
      await ink.click();
      assert.notEqual(await ink.getAttribute("aria-pressed"), before);
      await page.locator("#hole").click();
      await page.getByRole("button", { name: "Play motion" }).click();
      const start = await page.evaluate(() => window.diskDraws);
      await page.waitForFunction((n) => window.diskDraws > n + 5, start);
      await page.getByRole("button", { name: "Pause motion" }).click();
    }
    await page.evaluate(() => document.fonts.ready);
    assert(await page.evaluate(() => document.fonts.check("15px Space")));
    assert.equal(await page.locator(".row").count(), data.artworks.length);
    if (await page.locator("article").count()) {
      await page.locator('nav a[href="#prints"]').click();
      await page.locator("article .original").first().waitFor();
      await page.locator(".see").first().click();
      await page.locator(".lens img").waitFor();
      assert.equal(await page.getByLabel("Copy link").count(), 0);
      await page.getByLabel("Close", { exact: true }).click();
      await page.locator("dialog").waitFor({ state: "detached" });
    }
    await page.locator('nav a[href="#archive"]').click();
    if (data.artworks.length) {
      await page.locator(".row").first().click();
      await page.locator(".lens img").waitFor();
      if (mobile) {
        // Exercise every original through its actual artwork and variant route.
        for (const a of data.artworks) {
          for (const [i, path] of [
            a.imageUrl,
            ...(a.gallery || []),
          ].entries()) {
            await page.evaluate(
              (hash) => {
                location.hash = hash;
              },
              "#work/" + a.id + "/" + i,
            );
            await page.waitForFunction((path) => {
              const img = document.querySelector(".lens img");
              window.media ??= JSON.parse(
                document.querySelector("#embedded-images").textContent,
              );
              return (
                img?.complete &&
                img.naturalWidth &&
                img.src === window.media[path]
              );
            }, path);
          }
        }
      }
    }
    assert.deepEqual(problems, []);
    console.log(page.viewportSize().width, "offline navigation OK");
    await page.close();
  }
} finally {
  await browser.close();
}
