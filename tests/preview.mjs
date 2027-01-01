// Run after npm run build. Stay on loopback unless --live is explicitly set.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
import data from "../src/data.json" with { type: "json" };

async function gestures(page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type, ...touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const finish = () => send("touchEnd");
  const start = (...points) => send("touchStart", ...points);
  const move = (...points) => send("touchMove", ...points);
  const box = await page.locator(".touchSplit").first().boundingBox();
  const onPrint = (fraction, dy = 0) => ({
    x: box.x + box.width * fraction,
    y: box.y + box.height / 2 + dy,
  });
  await start(onPrint(0.68));
  await move(onPrint(0.27));
  await finish();
  const slider = page.locator("article input").first();
  const split = await slider.inputValue();
  assert(Math.abs(Number(split) - 27) < 2, "Touch comparison missed target");
  const before = await page.evaluate(() => scrollY);
  await start(onPrint(0.4));
  for (const dy of [-20, -45, -75, -105]) await move(onPrint(0.4, dy));
  await finish();
  await page.waitForFunction((y) => scrollY > y + 25, before);
  assert.equal(await slider.inputValue(), split, "Scrolling changed the split");
  await page.locator(".see").first().tap();
  await page.locator(".lens img").waitFor();
  const lens = page.locator(".lens");
  const rect = await lens.boundingBox();
  const finger = (id, dx) => ({
    id,
    x: rect.x + rect.width / 2 + dx,
    y: rect.y + rect.height / 2,
  });
  await start(finger(1, -35), finger(2, 35));
  await move(finger(1, -110), finger(2, 110));
  await page.locator(".lens.zoomed").waitFor();
  await send("touchEnd", finger(2, 110));
  const x = await lens.evaluate((el) => el.scrollLeft);
  await move(finger(1, -55));
  await finish();
  await page.waitForTimeout(150);
  assert(
    (await lens.evaluate((el) => el.scrollLeft)) < x - 25,
    "The remaining finger must continue panning after pinch",
  );
  assert.equal(await page.locator(".lens.zoomed").count(), 1);
  await page.getByText("Fit", { exact: true }).tap();
  const current = page.url();
  await start(finger(1, 90));
  await move(finger(1, -90));
  await finish();
  await page.waitForFunction((old) => location.href !== old, current);
  await page.locator(".lens img").waitFor();
}

async function check(browser, url, mobile) {
  const page = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 },
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "no-preference",
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.addInitScript(() => {
    window.draws = {};
    const proto = CanvasRenderingContext2D.prototype;
    for (const name of ["putImageData", "clearRect"]) {
      const original = proto[name];
      proto[name] = function (...args) {
        const id =
          this.canvas.id ||
          this.canvas.parentElement?.dataset.scene ||
          "footer";
        draws[id] = (draws[id] || 0) + 1;
        return original.apply(this, args);
      };
    }
  });
  async function sample(label, expected) {
    await page.waitForTimeout(300);
    const counts = await page.evaluate(async () => {
      window.draws = {};
      await new Promise((resolve) => setTimeout(resolve, 600));
      return draws;
    });
    console.log(page.viewportSize().width, label, counts);
    assert.deepEqual(Object.keys(counts), expected ? [expected] : [], label);
    if (expected) assert(counts[expected] > 1);
  }
  async function jump(selector) {
    await page
      .locator(selector)
      .first()
      .evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  }
  await page.goto(url + "#work/" + data.artworks[0].id + "/0");
  await page.locator(".lens img").waitFor();
  await sample("direct link");
  assert(
    !(await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .some((entry) => /\/(gas|sky)-/.test(entry.name)),
    )),
    "Hidden disk downloaded textures",
  );
  await page.goto(url + "&home");
  await page.locator("#threads").waitFor();
  await sample("cover", "threads");
  const resources = await page.evaluate(() =>
    performance.getEntriesByType("resource").map((entry) => ({
      path: new URL(entry.name).pathname,
      bytes: entry.encodedBodySize,
      initiator: entry.initiatorType,
    })),
  );
  const textures = resources.filter(({ path }) =>
    /^\/assets\/(gas|sky)-/.test(path),
  );
  assert.equal(textures.length, 2, "Expected one pair of disk textures");
  for (const { path } of textures)
    assert.equal(path.includes("-mobile-"), mobile, path);
  if (mobile)
    assert(
      textures.reduce((sum, file) => sum + file.bytes, 0) < 180000,
      "Mobile textures exceeded 180 KB",
    );
  assert.deepEqual(
    resources
      .filter(({ path }) => path.startsWith("/assets/azure-"))
      .map((file) => file.initiator),
    ["link"],
    "Expected a single preloaded cover image",
  );
  assert(
    !resources.some(({ path }) =>
      /^\/artworks\/|^\/thumbs\/.*-480\.webp$/.test(path),
    ),
    "Original or large preview loaded on cover",
  );
  assert.equal(page.workers().length, 1, "Expected background Canvas renderer");
  const title = page.locator("#cover h1");
  const box = await title.boundingBox();
  assert(box.y + box.height < (await page.locator(".base").boundingBox()).y);
  if (data.meta.name.toUpperCase() === "IKE")
    assert.match(
      await title.locator("img").getAttribute("src"),
      /^data:image\/svg/,
    );
  await page.locator("#motion").click();
  await sample("manual pause");
  await page.locator("#motion").click();
  await jump("article");
  const kind = await page.locator("article").first().getAttribute("data-scene");
  await sample("selected work", kind);
  await page
    .locator("article")
    .first()
    .locator(".sheet, .plates img")
    .evaluateAll((images) => Promise.all(images.map((img) => img.decode())));
  if (mobile) await gestures(page);
  else await page.locator(".see").first().click();
  await page.locator("dialog").waitFor();
  await sample("viewer");
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "detached" });
  await jump("article");
  await sample("resume", kind);
  await jump("#archive");
  await sample("index");
  await jump("footer");
  await sample("footer", "footer");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await sample("reduced motion");
  await jump("#cover");
  await sample("still cover");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await sample("resume cover", "threads");
  await page.addInitScript(() => {
    window.OffscreenCanvas = undefined;
  });
  await page.reload();
  await page.locator("#threads").waitFor();
  assert.equal(page.workers().length, 0);
  await sample("without OffscreenCanvas", "threads");
  assert.deepEqual(errors, []);
  await page.close();
}

const live = process.argv.includes("--live");
const server = live
  ? null
  : await preview({ preview: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.IKE_BROWSER });
  const url = live
    ? "https://ike-folio.vercel.app/?canvas"
    : "http://127.0.0.1:" + server.httpServer.address().port + "/?canvas";
  for (const mobile of [true, false]) await check(browser, url, mobile);
} finally {
  await browser?.close();
  server?.httpServer.close();
}
