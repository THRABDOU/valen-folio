import fs from "node:fs";
import { pipeline } from "node:stream/promises";
import { createHash, hash, randomUUID } from "node:crypto";
import sharp from "sharp";

const maximum = 48 * 1024 * 1024;
const sum = (path) => hash("sha256", fs.readFileSync(path));
export async function inspect(path, sha256, provenance, url) {
  const image = sharp(fs.readFileSync(path), {
    limitInputPixels: 80000000,
    failOn: "warning",
  });
  const info = await image.metadata();
  const {
    format,
    orientation = 1,
    hasProfile,
    autoOrient: { width, height },
  } = info;
  if (
    !["webp", "jpeg", "png"].includes(format) ||
    info.pages > 1 ||
    Math.max(width, height) > 20000
  )
    throw Error();
  await image.clone().autoOrient().resize(1, 1).raw().toBuffer();
  const thumbs = {};
  fs.mkdirSync("public/thumbs", { recursive: true });
  for (const size of [96, 480]) {
    const name = "/thumbs/" + sha256 + "-" + size + ".webp";
    if (!fs.existsSync("public" + name)) {
      const tmp = ".studio/" + randomUUID();
      await image
        .clone()
        .autoOrient()
        .resize({
          width: size,
          height: size,
          fit: "inside",
          withoutEnlargement: true,
        })
        .toColourspace("srgb")
        .webp({ quality: 91, smartSubsample: true })
        .toFile(tmp);
      fs.renameSync(tmp, "public" + name);
    }
    thumbs[size] = name;
  }
  return {
    url: url || "/artworks/" + sha256 + "." + format,
    provenance,
    sha256,
    bytes: fs.statSync(path).size,
    format,
    width,
    height,
    orientation,
    hasProfile,
    thumbs,
  };
}
export async function storeUpload(req, res) {
  const bytes = Number(req.get("content-length"));
  if (!Number.isSafeInteger(bytes) || bytes <= 0 || bytes > maximum) {
    // Drain without buffering so the loopback proxy can deliver the 413 response.
    for await (const _ of req) {
    }
    return res
      .status(413)
      .send(
        "Choose a file up to 48 MiB. Keep larger masters offline for separate hosting review.",
      );
  }
  if (!req.is("application/octet-stream") || req.get("content-encoding"))
    return res.sendStatus(415);
  const tmp = ".studio/" + randomUUID();
  try {
    const digest = createHash("sha256");
    req.on("data", (part) => digest.update(part));
    await pipeline(
      req,
      fs.createWriteStream(tmp, { flags: "wx", flush: true }),
    );
    const sha = digest.digest("hex");
    if (fs.statSync(tmp).size !== bytes || sum(tmp) !== sha)
      return res.status(422).send("Transfer verification failed. Retry.");
    let media;
    try {
      media = await inspect(tmp, sha, "original");
    } catch {
      return res
        .status(422)
        .send(
          "Use a valid, still PNG, JPEG or WebP up to 80 megapixels and 20000 pixels per side. Check available disk space.",
        );
    }
    const dest = "public" + media.url;
    if (!fs.existsSync(dest)) fs.renameSync(tmp, dest);
    if (sum(dest) !== sha) throw Error("Integrity error");
    res.json(media);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}
export function validateMedia(m, works, media) {
  const used = new Set(
    works.flatMap((w) => [w.imageUrl, ...(w.gallery ?? [])]),
  );
  if (m.cover) used.add(m.cover);
  for (const url of used) {
    if (!/^\/artworks\/[\w-]+\.(webp|png|jpeg|jpg)$/.test(url)) return false;
    const entry = media[url];
    if (
      !entry ||
      entry.url !== url ||
      entry.sha256 !== sum("public" + url) ||
      entry.bytes !== fs.statSync("public" + url).size ||
      !(entry.width > 0 && entry.height > 0)
    )
      return false;
    for (const n of [96, 480])
      if (
        entry.thumbs[n] !== "/thumbs/" + entry.sha256 + "-" + n + ".webp" ||
        !fs.existsSync("public" + entry.thumbs[n])
      )
        return false;
  }
  return true;
}
