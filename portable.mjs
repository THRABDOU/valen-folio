// Build in memory so the running localhost preview and .release stay intact.
import { build } from "vite";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname } from "node:path";
import assert from "node:assert/strict";
import { files, thumbnails } from "./verify-media.js";

const { output } = await build({
  mode: "portable",
  build: { write: false, assetsInlineLimit: Number.MAX_SAFE_INTEGER },
});
const types = {
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
};
function inline(path) {
  const type = types[extname(path)];
  assert(type, "Unknown asset type " + path);
  return "data:" + type + ";base64," + readFileSync("public" + path, "base64");
}
const images = Object.fromEntries(
  [...files, ...thumbnails].map((path) => [path, inline(path)]),
);
const licenses = ["anton", "space-grotesk", "bodoni-moda"]
  .map((name) => readFileSync("public/press/" + name + "-LICENSE.txt", "utf8"))
  .join("\n");
const chunks = output.filter((item) => item.type === "chunk");
assert.equal(chunks.length, 1, "Offline review needs a single script");
const css = output
  .filter((item) => item.fileName.endsWith(".css"))
  .map((item) => item.source)
  .join("\n")
  .replace(/\/press\/[\w-]+\.(?:png|woff2)/g, inline);
const code = chunks[0].code
  .replace(/\/press\/(?:iris|ike)\.svg/g, inline)
  .replace(/<\/script/gi, "<\\/script");
assert(!/editPasscode|IKE \/ Studio|api\/upload|#admin/.test(code));
assert(!/\/assets\/[\w-]+\.webp/.test(code), "Unbundled disk texture");
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#020305">
<title>IKE — Offline review</title>
<style>${css}</style>
</head>
<body>
<div id="root"></div>
<noscript>Open this file in a browser with JavaScript enabled to review the portfolio.</noscript>
<script type="application/json" id="embedded-images">${JSON.stringify(images)}</script>
<script type="module">${code}</script>
<pre hidden>${licenses.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</pre>
</body>
</html>`;
mkdirSync(".review", { recursive: true });
const destination = ".review/IKE-Portfolio.html";
writeFileSync(destination, html);
console.log(destination, Buffer.byteLength(html), "bytes");
