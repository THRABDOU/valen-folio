import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium, webkit } from "playwright-core";
import { preview } from "vite";
import data from "../src/data.json" with { type: "json" };

const origin = "https://ike-folio.vercel.app";
const file = (path) => fs.readFileSync(".release" + path, "utf8");
const schema = (html) =>
  JSON.parse(
    html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
  );
const sitemap = file("/sitemap.xml");
assert.equal(
  schema(file("/index.html")).mainEntity.itemListElement.length,
  data.artworks.length,
);
assert.equal(fs.readdirSync(".release/work").length, data.artworks.length);
for (const a of data.artworks) {
  const path = "/work/" + a.id + ".html";
  const html = file(path),
    record = schema(html);
  assert.equal(record["@type"], "VisualArtwork");
  assert.equal(record.name, a.title);
  assert.equal(record.url, origin + path);
  assert.equal(record.image, origin + a.imageUrl);
  assert(sitemap.includes("<loc>" + record.url + "</loc>"));
  assert(html.includes('<link rel="canonical" href="' + record.url + '">'));
  assert(
    html.includes('<meta property="og:image" content="' + record.image + '">'),
  );
  assert(!html.includes('as="image"'));
  for (const tag of [
    "<title>",
    'name="description"',
    'rel="canonical"',
    'property="og:title"',
    'property="og:image"',
  ])
    assert.equal(html.split(tag).length, 2, tag);
}
console.log(
  "Verified sitemap and metadata for",
  data.artworks.length,
  "artwork pages",
);
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const base = "http://127.0.0.1:" + server.httpServer.address().port;

async function scan(page, where) {
  const problems = await page.evaluate(async () => {
    const result = await window.axe.run({
      runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
    });
    return result.violations.map((v) => [
      v.id,
      v.nodes[0].target,
      v.nodes[0].failureSummary,
    ]);
  });
  assert.deepEqual(problems, [], where + " " + JSON.stringify(problems));
}
async function check(engine) {
  const chrome = engine === chromium;
  const browser = await engine.launch(
    chrome ? { executablePath: process.env.IKE_BROWSER } : {},
  );
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const errors = [];
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await p.addInitScript(() => {
      window.blocked = [];
      document.addEventListener("securitypolicyviolation", (e) =>
        blocked.push(e.violatedDirective),
      );
    });
    if (chrome)
      await p.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
    const r = await p.goto(base + "/?canvas");
    assert.match(
      r.headers()["content-security-policy"],
      /frame-ancestors 'none'/,
    );
    await p.locator("#threads").waitFor();
    await p.getByRole("button", { name: "Play motion" }).waitFor();
    if (chrome) {
      await scan(p, "cover");
      await p.keyboard.press("Tab");
      assert(await p.locator(".skip:focus").count());
      await p.keyboard.press("Enter");
      await p.locator("#archive:focus").waitFor();
      await scan(p, "archive");
    }
    const row = p.locator(".row").first();
    const href = await row.getAttribute("href");
    await row.focus();
    await p.keyboard.press("Enter");
    await p.locator("dialog .original:visible").waitFor();
    assert.equal(new URL(p.url()).pathname, href);
    const lens = p.locator(".lens");
    await lens.focus();
    await p.keyboard.press("=");
    await p.locator(".zoomed").waitFor();
    await p.keyboard.press("0");
    await p.locator(".zoomed").waitFor({ state: "detached" });
    if (chrome) await scan(p, "dialog");
    await p.keyboard.press("Escape");
    await p.locator("dialog").waitFor({ state: "detached" });
    await p.locator(".row:focus").waitFor({ timeout: 3000 });
    await p.goForward();
    await p.locator("dialog .original:visible").waitFor();
    await p.goto(base + href);
    await p.locator("dialog .original:visible").waitFor();
    await p.locator('button[aria-label="Close"]').tap();
    await p.locator("dialog").waitFor({ state: "detached" });
    assert.equal(new URL(p.url()).pathname, "/");
    await p
      .locator("#cover")
      .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    for (const [width, height] of [
      [844, 390],
      [320, 568],
      [768, 1024],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "overflow at " + width,
      );
    }
    assert.deepEqual(await p.evaluate(() => blocked), []);
    await p.setViewportSize({ width: 390, height: 844 });
    const fits = await p.evaluate(() => {
      const cover = document.querySelector("#cover");
      const sizes = Array.from(cover.querySelectorAll("*"), (el) => [
        el,
        parseFloat(getComputedStyle(el).fontSize),
      ]);
      for (const [el, n] of sizes) el.style.fontSize = n * 2 + "px";
      const box = (selector) =>
        cover.querySelector(selector).getBoundingClientRect();
      return (
        box("header").bottom <= box("h1").top &&
        box("h1").bottom <= box(".base").top &&
        [...cover.querySelectorAll("a,button:not(#hole)")].every((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.right <= innerWidth + 1 &&
            r.left >= -1 &&
            r.bottom <= box(".base").bottom + 1
          );
        })
      );
    });
    assert(fits, "Cover overlaps or clips at doubled text size");
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "touch, reduced motion, keyboard, routes, layout and CSP passed",
    );
    if (chrome) {
      const plain = await browser.newPage({ javaScriptEnabled: false });
      await plain.goto(base + "/");
      assert.equal(
        await plain.locator("noscript a").count(),
        data.artworks.length,
      );
      await plain.locator("noscript a").first().click();
      assert.equal(
        await plain.locator("h1").innerText(),
        data.artworks[0].title,
      );
      const desk = await browser.newPage({
        viewport: { width: 1280, height: 900 },
        reducedMotion: "reduce",
      });
      await desk.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
      await desk.goto(base + "/");
      await desk.locator(".see").first().scrollIntoViewIfNeeded();
      await desk.locator("article .original:visible").first().waitFor();
      await scan(desk, "desktop selected work");
      console.log("Chromium axe checks and no-script links passed");
    }
  } finally {
    await browser.close();
  }
}
try {
  if (!process.argv.includes("--webkit-only")) await check(chromium);
  if (!process.argv.includes("--chromium-only")) await check(webkit);
} finally {
  await server.close();
}
