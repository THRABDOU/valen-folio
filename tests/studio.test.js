import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { resolve } from "node:path";
import { hash } from "node:crypto";
import sharp from "sharp";
import { build } from "vite";
import { start, ticket } from "../admin-server.js";
const digest = (b) => hash("sha256", b);
test("local-only studio, edits and exact static delivery", async (t) => {
  const home = process.cwd();

  const scratch = resolve(fs.mkdtempSync(".fixture-test "));
  for (const name of [
    "package.json",
    "src",
    "horizon",
    "public",
    "index.html",
    "vite.config.js",
    "publication.js",
    "vercel.json",
  ])
    fs.cpSync(name, resolve(scratch, name), { recursive: true });
  process.chdir(scratch);
  let stop;
  t.after(async () => {
    await stop?.();
    process.chdir(home);
    if (scratch.startsWith(resolve(home, ".fixture-test ")))
      fs.rmSync(scratch, { recursive: true, force: true, maxRetries: 3 });
  });
  stop = await start();
  const origin = "http://127.0.0.1:5173";
  let cookie = "";
  const post = (route, body = {}, source = origin) =>
    fetch(origin + "/api/" + route, {
      method: "POST",
      headers: {
        origin: source,
        cookie,
        "X-Studio": "1",
        "Content-Type": Buffer.isBuffer(body)
          ? "application/octet-stream"
          : "application/json",
      },
      body: Buffer.isBuffer(body) ? body : JSON.stringify(body),
    });
  async function login() {
    const token = ticket(),
      r = await post("session", { token });
    assert.equal(r.status, 204);
    cookie = r.headers.get("set-cookie").split(";")[0];
    assert.equal((await post("session", { token })).status, 401);
  }
  assert.equal((await post("data")).status, 401);
  assert.equal((await post("save")).status, 401);
  await login();
  assert.equal((await post("save", {}, "https://example.com")).status, 403);
  const state = await (await post("data")).json(),
    { data } = state;
  const previous = fs.readFileSync("src/data.json");
  assert.equal((await post("upload", Buffer.from("bad"))).status, 422);
  assert.equal(
    (await post("upload", Buffer.alloc(48 * 1024 * 1024 + 1))).status,
    413,
  );
  const large = await sharp(
    Buffer.from(
      '<svg width="6000" height="4000"><rect width="6000" height="4000" fill="#ffeeee"/><text x="56" y="45" font-size="12">Fine detail 0123456789</text></svg>',
    ),
  )
    .png()
    .toBuffer();
  const jpeg = await sharp(large)
    .resize(960)
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  const alpha = await sharp({
    create: { width: 240, height: 400, channels: 4, background: "#f507" },
  })
    .webp({ lossless: true })
    .toBuffer();
  const media = [];
  for (const bytes of [large, jpeg, alpha]) {
    const r = await post("upload", bytes);
    assert.equal(r.status, 200);
    const entry = await r.json();
    media.push(entry);
    data.media[entry.url] = entry;
    assert.equal(entry.sha256, digest(bytes));
    assert.equal(entry.bytes, bytes.length);
    assert.equal(digest(fs.readFileSync("public" + entry.url)), entry.sha256);
    for (const path of Object.values(entry.thumbs))
      assert.notEqual(digest(fs.readFileSync("public" + path)), entry.sha256);
    console.log(
      entry.format,
      entry.bytes,
      entry.width,
      entry.height,
      entry.orientation,
      entry.hasProfile,
      entry.sha256,
    );
  }
  assert.equal(media[1].orientation, 6);
  assert(media[1].hasProfile);
  const records = media.map(({ url }, i) => ({
    ...data.artworks[0],
    title: "Test print " + i,
    id: "fixture" + i,
    format: i ? "poster" : "banner",
    imageUrl: url,
    gallery: [media[(i + 1) % 3].url],
  }));
  data.artworks.push(...records);
  data.meta.exhibitions = records.map((a) => ({
    id: a.id,
    paper: "#ececec",
    pair: [0, 1],
  }));
  async function save() {
    const r = await post("save", state);
    assert.equal(r.status, 200, await r.clone().text());
    state.revision = (await r.json()).revision;
  }
  const initial = state.revision;
  const rename = fs.renameSync;
  try {
    fs.renameSync = () => {
      throw Error("simulated failed rename");
    };
    assert.equal((await post("save", state)).status, 500);
  } finally {
    fs.renameSync = rename;
  }
  assert.deepEqual(fs.readFileSync("src/data.json"), previous);
  await save();
  const backups = fs
    .readdirSync(".studio")
    .filter((path) => path.endsWith("-" + initial + ".json"));
  assert(backups.length > 0);
  assert.deepEqual(fs.readFileSync(resolve(".studio", backups[0])), previous);
  assert.equal(
    (await post("save", { ...state, revision: initial })).status,
    409,
  );
  data.meta.exhibitions.reverse();
  records[0].title = "Replacement";
  records[0].imageUrl = media[2].url;
  await save();
  data.artworks.pop();
  const last = data.meta.exhibitions.shift();
  await save();
  assert(fs.existsSync("public" + media[2].url));
  data.artworks.push(records[2]);
  data.meta.exhibitions.unshift(last);
  records[0].imageUrl = media[0].url;
  await save();
  await post("logout");
  assert.equal((await post("data")).status, 401);
  await stop();
  stop = await start();
  await login();
  assert.deepEqual((await (await post("data")).json()).data, data);
  // A removed work may still have a registry entry and files in Studio.
  const removed = await (
    await post("upload", await sharp(alpha).resize(50).png().toBuffer())
  ).json();
  data.media[removed.url] = removed;
  await save();
  await build({ logLevel: "error" });
  for (const file of [removed.url, ...Object.values(removed.thumbs)]) {
    assert(fs.existsSync("public" + file));
    assert(!fs.existsSync(".release" + file));
  }
  for (const file of fs
    .readdirSync(".release/assets")
    .filter((f) => f.endsWith(".js")))
    assert(
      !fs
        .readFileSync(".release/assets/" + file, "utf8")
        .includes(removed.sha256),
    );
  for (const entry of media) {
    assert.equal(digest(fs.readFileSync(".release" + entry.url)), entry.sha256);
    assert.equal(
      digest(
        Buffer.from(await (await fetch(origin + entry.url)).arrayBuffer()),
      ),
      entry.sha256,
    );
  }
  if (process.env.IKE_BROWSER) {
    const { chromium } = await import("playwright-core");
    const browser = await chromium.launch({
      executablePath: process.env.IKE_BROWSER,
    });
    try {
      for (const [width, height] of [
        [1440, 900],
        [390, 844],
      ]) {
        const p = await browser.newPage({
          viewport: { width, height },
          reducedMotion: "reduce",
        });
        await p.goto(origin);
        p.setDefaultTimeout(9000);
        for (const a of records) {
          const article = p
            .locator("article")
            .filter({ hasText: a.title })
            .first();
          await article.scrollIntoViewIfNeeded();
          for (const [i, url] of [a.imageUrl, ...a.gallery].entries()) {
            await article.locator(".plates button").nth(i).click();
            const selected = article.locator(".original").last();
            await selected.waitFor();
            assert.equal(
              await selected.evaluate((im) => im.currentSrc),
              origin + url,
            );
            await article.locator(".see").click();
            const img = p.locator(".lens img");
            await img.waitFor();
            const src = await img.evaluate((im) => im.currentSrc);
            assert.equal(src, origin + url);
            assert.equal(
              digest(await (await p.request.get(src)).body()),
              data.media[url].sha256,
            );
            await p.keyboard.press("Escape");
            await p.locator("dialog").waitFor({ state: "detached" });
          }
        }
        await p.close();
      }
      const admin = await browser.newPage();
      admin.setDefaultTimeout(6000);
      await admin.goto(origin + "/#admin/" + ticket());
      const rows = admin.locator(".catalog-item button");
      const firstTitle = await rows.first().innerText();
      await admin.locator(".catalog-item .grip").first().dragTo(rows.nth(1));
      assert.equal(await rows.nth(1).innerText(), firstTitle);
      await admin.getByText("Undo", { exact: true }).click();
      assert.equal(await rows.first().innerText(), firstTitle);
      const shows = admin.locator(".exhibit");
      await admin
        .locator(".order-list")
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "instant" }),
        );
      const firstShow = await shows.first().innerText();
      await shows.first().locator(".grip").dragTo(shows.nth(1));
      assert.equal(await shows.nth(1).innerText(), firstShow);
      await admin.getByText("Undo", { exact: true }).click();
      await admin.getByLabel("Opening ink").selectOption("red");
      await admin.getByText("Keep draft", { exact: true }).click();
      await admin.getByText("Draft kept in this tab.").waitFor();
      await admin.reload();
      await admin.getByText("Restore draft", { exact: true }).click();
      assert.equal(await admin.getByLabel("Opening ink").inputValue(), "red");
      await admin.getByText("Reset disk settings").click();
      assert.notEqual(
        await admin.getByLabel("Opening ink").inputValue(),
        "red",
      );
      await admin.getByLabel("Opening ink").selectOption("red");
      await admin.getByLabel("Atmosphere").first().selectOption("rain");
      await admin.getByLabel("Presentation").first().selectOption("single");
      await admin.getByText("Save locally", { exact: true }).click();
      await admin.getByText("Saved locally.").waitFor();
      assert.equal(await admin.getByText("Restore draft").count(), 0);
      await admin.reload();
      await admin.getByLabel("Opening ink").waitFor();
      assert.equal(await admin.getByLabel("Opening ink").inputValue(), "red");
      assert.equal(
        await admin.getByLabel("Atmosphere").first().inputValue(),
        "rain",
      );
      await admin.getByText("Phone preview").click();
      const preview = admin.frameLocator("iframe");
      await preview.locator('#ink[aria-pressed="true"]').waitFor();
      await preview
        .locator('article[data-scene="rain"][data-frame="single"]')
        .first()
        .waitFor();
      await admin.locator("iframe").evaluate((frame) =>
        frame.contentWindow.postMessage(
          {
            draft: {
              meta: {
                name: "IKE",
                themes: [],
                exhibitions: [],
                startInk: "blue",
                motion: "pause",
              },
              artworks: [],
            },
          },
          location.origin,
        ),
      );
      await admin
        .frameLocator("iframe")
        .getByText("No published work yet.")
        .waitFor();
      await preview.locator('#ink[aria-pressed="false"]').waitFor();
      await preview.getByRole("button", { name: "Play motion" }).waitFor();
      assert.equal(
        await preview
          .locator("#cover")
          .evaluate((el) => el.style.getPropertyValue("--accent")),
        "#54e4ff",
      );
      await admin.getByText("Close preview").click();
      await admin.getByText("+ Add artwork").click();
      await admin.getByLabel("Title", { exact: true }).fill("UI proof");
      await admin.getByText("Save locally", { exact: true }).click();
      await admin.getByText(/Check titles/).waitFor();
      assert.equal(
        await admin.getByLabel("Title", { exact: true }).inputValue(),
        "UI proof",
      );
      await admin.getByLabel("Upload original").setInputFiles({
        name: "alpha.webp",
        mimeType: "image/webp",
        buffer: alpha,
      });
      await admin.getByText(/Original verified/).waitFor();
      await admin.getByText("Save locally", { exact: true }).click();
      await admin.getByText("Saved locally.").waitFor();
      await admin.reload();
      await admin.getByRole("button", { name: "UI proof" }).click();
      admin.on("dialog", (d) => d.accept());
      await admin.getByText("Delete artwork").click();
      await admin.getByText("Undo", { exact: true }).click();
      await admin.getByRole("button", { name: "UI proof" }).waitFor();
      await admin.getByText("Sign out").click();
      await admin.getByText(/Signed out/).waitFor();
    } finally {
      await browser.close();
    }
  }
});
