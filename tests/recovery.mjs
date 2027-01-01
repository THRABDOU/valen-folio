// Restore a private, content-addressed checkpoint into an isolated directory.
// Never replace live Studio files during verification.
import assert from "node:assert/strict";
import { hash } from "node:crypto";
import fs from "node:fs";
import { join, resolve } from "node:path";
import { files, thumbnails } from "../verify-media.js";
const entries = [
  "src/data.json",
  ...[...files, ...thumbnails].map((p) => "public" + p),
];
const digest = (path) => hash("sha256", fs.readFileSync(path));
const manifest = Object.fromEntries(entries.map((p) => [p, digest(p)]));
const snapshot = resolve(
  ".studio",
  "recovery-" + hash("sha256", JSON.stringify(manifest)).slice(0, 16),
);
function copy(from, to, path) {
  const target = join(to, path);
  fs.mkdirSync(resolve(target, ".."), { recursive: true });
  fs.copyFileSync(join(from, path), target, fs.constants.COPYFILE_EXCL);
}
if (!fs.existsSync(snapshot)) {
  fs.mkdirSync(snapshot, { recursive: true });
  for (const path of entries) copy(".", snapshot, path);
  fs.writeFileSync(
    join(snapshot, "manifest.json"),
    JSON.stringify(manifest, null, 2),
    { flag: "wx" },
  );
}
assert.deepEqual(
  JSON.parse(fs.readFileSync(join(snapshot, "manifest.json"))),
  manifest,
);
const scratch = fs.mkdtempSync(resolve(".studio", "restore-test-"));
try {
  for (const path of entries) {
    copy(snapshot, scratch, path);
    assert.equal(digest(join(scratch, path)), manifest[path], path);
  }
  const data = JSON.parse(fs.readFileSync(join(scratch, "src/data.json")));
  for (const path of files)
    assert.equal(data.media[path].sha256, manifest["public" + path]);
  console.log(
    "Verified isolated restore of",
    entries.length,
    "files from",
    snapshot,
  );
} finally {
  if (scratch.startsWith(resolve(".studio", "restore-test-")))
    fs.rmSync(scratch, { recursive: true, force: true });
}
