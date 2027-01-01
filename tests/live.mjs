// Read-only release check. Confirm the public build before requesting any
// artwork paths so a local draft cannot send unpublished filenames to Vercel.
import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { files, thumbnails } from "../verify-media.js";
import data from "../src/data.json" with { type: "json" };

const origin = "https://ike-folio.vercel.app";
const root = ".release";
assert.equal(
  process.argv[2],
  root,
  "Run npm run test:live after npm run build",
);

async function check(path) {
  const local = readFileSync(root + (path === "/" ? "/index.html" : path));
  const response = await fetch(origin + path, {
    redirect: "error",
    signal: AbortSignal.timeout(30000),
  });
  assert.equal(
    response.status,
    200,
    path + " returned HTTP " + response.status,
  );
  // Windows may check out these two text files with CRLF. Never normalize media.
  const digest = (bytes) =>
    hash(
      "sha256",
      path === "/robots.txt" || path === "/sitemap.xml"
        ? bytes.toString("utf8").replaceAll("\r\n", "\n")
        : bytes,
    );
  const expected = files.has(path) ? data.media[path].sha256 : digest(local);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(digest(bytes), expected, "Content mismatch at " + path);
  const policy = response.headers.get("cache-control") || "";
  if (path === "/") {
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.match(
      response.headers.get("content-security-policy") || "",
      /frame-ancestors 'none'/,
    );
    assert.doesNotMatch(policy, /immutable/i);
    assert.match(policy, /max-age=0\b|no-cache|no-store/i);
    console.log("Home page matched.", policy);
  } else if (path.startsWith("/assets/")) {
    assert.match(policy, /max-age=31536000\b/i, path);
    assert.match(policy, /immutable/i, path);
  }
}

async function checkGroup(label, paths) {
  const pending = [...paths];
  const count = pending.length;
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (pending.length) await check(pending.pop());
    }),
  );
  console.log(label, count, "matched");
}

await check("/");
const assets = readdirSync(root + "/assets").map((name) => "/assets/" + name);
assert(
  assets.some((path) => path.endsWith(".js")),
  "Missing built script",
);
await checkGroup("Versioned assets", assets);
await checkGroup(
  "Artwork pages",
  data.artworks.map((a) => "/work/" + a.id + ".html"),
);
await checkGroup("Site files", [
  "/press/iris.svg",
  "/press/stock.png",
  "/press/anton.woff2",
  "/press/bodoni-moda-italic.woff2",
  "/press/space-grotesk.woff2",
  "/og-image.png",
  "/robots.txt",
  "/sitemap.xml",
]);
await checkGroup("Originals", files);
await checkGroup("Thumbnails", thumbnails);
