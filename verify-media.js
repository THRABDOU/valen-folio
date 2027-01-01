import fs from "node:fs";
import { hash } from "node:crypto";
import assert from "node:assert/strict";
import data from "./src/data.json" with { type: "json" };

const root = process.argv[2] || "public";
export const files = new Set(
  [
    data.meta.cover,
    ...data.artworks.flatMap((a) => [a.imageUrl, ...(a.gallery || [])]),
  ].filter(Boolean),
);
export const thumbnails = new Set();
let bytes = 0;
for (const path of files) {
  const media = data.media[path];
  assert(media, "Missing media entry for " + path);
  assert.match(path, /^\/artworks\/[\w.-]+$/);
  const file = fs.readFileSync(root + path);
  assert.equal(file.length, media.bytes, path);
  assert.equal(hash("sha256", file), media.sha256, "Changed original " + path);
  for (const size of [96, 480]) {
    const thumb = media.thumbs[size];
    thumbnails.add(thumb);
    assert.equal(thumb, "/thumbs/" + media.sha256 + "-" + size + ".webp");
    assert(fs.statSync(root + thumb).size > 0, "Missing thumbnail " + thumb);
  }
  bytes += file.length;
}
console.log(files.size + " verified display files, " + bytes + " bytes");
for (const name of fs.readdirSync(root + "/artworks")) {
  if (name !== ".gitkeep" && !files.has("/artworks/" + name))
    console.warn(
      "Retained file outside the active selection, review before publishing:",
      name,
    );
}
if (root === ".release") {
  for (const [folder, allowed] of [
    ["artworks", files],
    ["thumbs", thumbnails],
  ]) {
    for (const name of fs.readdirSync(root + "/" + folder)) {
      const path = "/" + folder + "/" + name;
      assert(allowed.has(path), "Unexpected file in release " + path);
    }
  }
  const assets = root + "/assets";
  for (const name of fs.readdirSync(assets).filter((n) => n.endsWith(".js"))) {
    const code = fs.readFileSync(assets + "/" + name, "utf8");
    assert(
      !/editPasscode|IKE \/ Studio|Save locally|api\/upload|Replace original|#admin/.test(
        code,
      ),
      "Editor leaked into production",
    );
  }
}
