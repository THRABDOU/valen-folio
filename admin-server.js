import { createServer } from "vite";
import express from "express";
import { randomBytes, hash } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import { storeUpload, validateMedia } from "./media.js";

const host = "127.0.0.1",
  origin = "http://" + host + ":5173",
  target = "http://" + host + ":3001";
const random = () => randomBytes(32).toString("hex");
const digest = (x) => hash("sha256", x);
const file = "src/data.json",
  read = () => fs.readFileSync(file);
let invalidate = () => {};
const app = express(),
  sessions = new Map(),
  instance = random();
let token, deadline;
export function ticket() {
  token = random();
  deadline = Date.now() + 90000;
  return token;
}
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.headers.host !== host + ":5173" || req.get("X-Instance") !== instance)
    return res.sendStatus(403);
  if (req.path === "/api/status") return res.send(digest(instance));
  if (
    req.get("origin") !== origin ||
    req.get("X-Studio") !== "1" ||
    req.method !== "POST"
  )
    return res.sendStatus(403);
  next();
});
app.post("/api/session", express.json({ limit: "1kb" }), (req, res) => {
  if (!token || req.body?.token !== token || Date.now() > deadline)
    return res.sendStatus(401);
  token = null;
  const id = random(),
    maxAge = 4 * 3600000;
  sessions.set(id, Date.now() + maxAge);
  res
    .cookie("ikeSession", id, {
      sameSite: "strict",
      httpOnly: true,
      path: "/api",
      maxAge,
    })
    .sendStatus(204);
});
app.use((req, res, next) => {
  const id = req.headers.cookie?.match(
    /(?:^|; *)ikeSession=([a-f0-9]{64})\b/,
  )?.[1];
  if (!(sessions.get(id) > Date.now()))
    return res
      .status(401)
      .send("Session ended. Relaunch Portfolio to sign in.");
  if (req.path === "/api/logout") {
    sessions.delete(id);
    return res.clearCookie("ikeSession", { path: "/api" }).sendStatus(204);
  }
  next();
});
app.post("/api/data", (req, res) => {
  const bytes = read();
  res.json({ revision: digest(bytes), data: JSON.parse(bytes) });
});
app.post("/api/upload", storeUpload);
const string = (s) => typeof s === "string";
const list = (a) => Array.isArray(a) && a.every(string);
function valid({ meta: m, artworks: a, media }) {
  const color = (x) => /^#[0-9a-f]{6}$/i.test(x);
  if (
    !m ||
    ![undefined, "blue", "red"].includes(m.startInk) ||
    ![undefined, "system", "pause"].includes(m.motion) ||
    [
      ["speed", 0.25, 1.5],
      ["heroScale", 75, 125],
      ["blueHue", -90, 90],
      ["redHue", -90, 90],
    ].some(
      ([k, lo, hi]) =>
        m[k] !== undefined &&
        (!Number.isFinite(m[k]) || m[k] < lo || m[k] > hi),
    ) ||
    "editPasscode" in m ||
    !Array.isArray(a) ||
    ![m.name, m.heroNote, m.tagline, m.footerQuote, m.instagramUrl].every(
      string,
    ) ||
    (m.instagramUrl &&
      !/^https:\/\/(www\.)?instagram\.com\//i.test(m.instagramUrl))
  )
    return false;
  const ids = new Set(a.map((x) => x.id));
  return (
    ids.size === a.length &&
    m.themes.every((t) => color(t.color) && string(t.label) && string(t.id)) &&
    a.every(
      (x) =>
        /^[\w-]+$/.test(x.id) &&
        string(x.title) &&
        x.title.trim() &&
        string(x.format) &&
        list(x.tags) &&
        list(x.category) &&
        list(x.gallery ?? []) &&
        [x.description, x.medium].every((y) => y == null || string(y)),
    ) &&
    m.exhibitions.every(
      (x) =>
        ids.has(x.id) &&
        [undefined, "", "rain", "paper", "optical", "fire"].includes(
          x.atmosphere,
        ) &&
        [undefined, "single", "wide", "layered"].includes(x.frame) &&
        color(x.paper) &&
        Array.isArray(x.pair) &&
        x.pair.every(Number.isInteger),
    ) &&
    validateMedia(m, a, media)
  );
}
app.post("/api/save", express.json({ limit: "4mb" }), (req, res) => {
  const { revision, data } = req.body;
  const before = read();
  if (digest(before) !== revision)
    return res
      .status(409)
      .send(
        "Another edit was saved. Keep this tab and compare with a fresh tab.",
      );
  try {
    if (!valid(data)) throw Error();
  } catch {
    return res
      .status(422)
      .send("Check titles, media, ink colors and Instagram URL.");
  }
  const bytes = JSON.stringify(data, null, 2) + "\n",
    tmp = ".studio/" + random() + ".tmp";
  fs.writeFileSync(".studio/" + Date.now() + "-" + revision + ".json", before, {
    flag: "wx",
  });
  fs.writeFileSync(tmp, bytes, { flag: "wx", flush: true });
  fs.renameSync(tmp, file);
  invalidate();
  res.json({ revision: digest(bytes) });
});
app.use((err, req, res, next) =>
  res
    .status(err.status || 500)
    .send(
      err.status === 413
        ? "File too large."
        : "Local operation failed. Check disk space and file permissions.",
    ),
);
export async function start() {
  fs.mkdirSync(".studio", { recursive: true });
  const api = app.listen(3001, host);
  let vite;
  async function stop() {
    api.close();
    api.closeAllConnections();
    await vite?.close();
  }
  try {
    await once(api, "listening");
    vite = await createServer({
      server: {
        proxy: { "/api": { target, headers: { "X-Instance": instance } } },
      },
    });
    invalidate = () => {
      const mod = vite.moduleGraph.getModuleById(
        process.cwd().replaceAll("\\", "/") + "/src/data.json",
      );
      if (mod) vite.moduleGraph.invalidateModule(mod);
    };
    await vite.listen();
    const check = await fetch(origin + "/api/status", {
      signal: AbortSignal.timeout(4000),
    });
    if (
      (await check.text()) !== digest(instance) ||
      !(await (await fetch(origin)).text()).includes("src/main.jsx")
    )
      throw Error("Wrong project");
    return stop;
  } catch (e) {
    await stop();
    throw e;
  }
}
if (process.argv[1] === import.meta.filename) {
  try {
    const stop = await start();
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"])
      process.once(signal, async () => {
        await stop();
        process.exit();
      });
    const url = origin + "/#admin";
    console.log("Portfolio ready", url, "— Ctrl+C stops both services.");
    if (!process.env.IKE_NO_OPEN) {
      const link = url + "/" + ticket();
      const opener =
        process.platform === "win32"
          ? ["rundll32.exe", "url.dll,FileProtocolHandler"]
          : [process.platform === "darwin" ? "open" : "xdg-open"];
      const child = spawn(opener[0], [...opener.slice(1), link], {
        stdio: "ignore",
        windowsHide: true,
      });
      child.on("error", () =>
        console.error(
          "Browser failed to open. Check your default browser and restart.",
        ),
      );
    }
  } catch {
    console.error(
      "Could not start this studio. Check ports 5173 and 3001. Use the existing editor or close its window before restarting.",
    );
    process.exitCode = 1;
  }
}
