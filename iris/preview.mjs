// Loopback-only review server. Only the study and three existing brand
// assets are reachable, even while a local editing session is running.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const types = {
  js: "text/javascript",
  css: "text/css",
  html: "text/html",
  woff2: "font/woff2",
  webp: "image/webp",
  svg: "image/svg+xml",
};
const files = new Map();
for (const name of [
  "index.html",
  "study.css",
  "study.js",
  "thread.js",
  "gl.js",
  "spectrum.js",
  "azure.webp",
  "vermilion.webp",
  "fibres.webp",
])
  files.set("/" + name, new URL(name, import.meta.url));
for (const name of [
  "ike.svg",
  "space-grotesk.woff2",
  "bodoni-moda-italic.woff2",
])
  files.set("/" + name, new URL("../public/press/" + name, import.meta.url));
createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  const file = files.get(path === "/" ? "/index.html" : path);
  if (!file) {
    res.writeHead(404).end();
    return;
  }
  try {
    const bytes = await readFile(file);
    res
      .writeHead(200, {
        "Content-Type": types[file.pathname.split(".").pop()],
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
      })
      .end(bytes);
  } catch {
    res.writeHead(500).end();
  }
}).listen(4285, "127.0.0.1", () =>
  console.log("IKE · Iris   http://127.0.0.1:4285/"),
);
