// Optional single-file review copy for offline playback, including phones.
// Run from the repository root. Keep it out of public and the Vite build.
import { build } from "esbuild";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const load = (path) => readFile("horizon/" + path, "utf8");
let html = await load("index.html");
const css = await load("study.css");
const { outputFiles } = await build({
  entryPoints: ["horizon/study.js"],
  bundle: true,
  format: "iife",
  write: false,
  minify: true,
});
html = html
  .replace(/<link rel="stylesheet"[^>]*>/, () => "<style>" + css + "</style>")
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () => "<script>" + outputFiles[0].text + "</script>",
  );
for (const [file, type] of Object.entries({
  "ike.svg": "image/svg+xml",
  "space-grotesk.woff2": "font/woff2",
  "bodoni-moda-italic.woff2": "font/woff2",
  "azure.webp": "image/webp",
  "gas.webp": "image/webp",
  "sky.webp": "image/webp",
})) {
  const data = await readFile(
    (file.endsWith(".webp") ? "horizon/" : "public/press/") + file,
  );
  if (!html.includes(file)) throw Error("Missing asset reference " + file);
  html = html.replaceAll(
    file,
    "data:" + type + ";base64," + data.toString("base64"),
  );
}
await mkdir(".review/horizon", { recursive: true });
await writeFile(".review/horizon/IKE-Black-Hole.html", html);
