import fs from "node:fs";
import { resolve, join } from "node:path";
import { defineConfig, normalizePath } from "vite";
import react from "@vitejs/plugin-react";
import { publishPages } from "./publication.js";

// Studio retains removed and cancelled uploads. Ship only files referenced
// by the same data snapshot that the visitor will see.
function portfolioMedia() {
  let files, portfolio;
  return {
    name: "portfolio-media",
    apply: "build",
    enforce: "pre",
    transform(source, id) {
      if (id !== normalizePath(resolve("src/data.json"))) return;
      const data = JSON.parse(source);
      portfolio = data;
      const active = new Set(
        [
          data.meta.cover,
          ...data.artworks.flatMap((a) => [a.imageUrl, ...(a.gallery || [])]),
        ].filter(Boolean),
      );
      files = new Set();
      for (const url of active) {
        const entry = data.media[url];
        if (!entry || !/^\/artworks\/[\w-][\w.-]*$/.test(url))
          this.error("Invalid artwork " + url);
        files.add(url);
        for (const size of [96, 480]) {
          const thumb = entry.thumbs[size];
          if (!/^\/thumbs\/[a-f0-9]{64}-(96|480)\.webp$/.test(thumb))
            this.error("Invalid thumbnail for " + url);
          files.add(thumb);
        }
      }
      data.media = Object.fromEntries(
        [...active].map((url) => [url, data.media[url]]),
      );
      return { code: JSON.stringify(data), map: null };
    },
    transformIndexHtml(_, { bundle }) {
      if (portfolio?.meta.cover || !bundle) return;
      const plate = Object.values(bundle).find(
        (file) => file.type === "asset" && file.names.includes("azure.webp"),
      );
      if (plate)
        return [
          {
            tag: "link",
            attrs: {
              rel: "preload",
              as: "image",
              href: "/" + plate.fileName,
              fetchpriority: "high",
            },
          },
        ];
    },
    writeBundle({ dir }) {
      if (!files) this.error("Portfolio data was not loaded");
      for (const name of fs.readdirSync("public")) {
        if (name === "artworks" || name === "thumbs") continue;
        fs.cpSync(join("public", name), join(dir, name), { recursive: true });
      }
      for (const folder of ["artworks", "thumbs"])
        fs.mkdirSync(join(dir, folder), { recursive: true });
      for (const file of files)
        fs.copyFileSync(join("public", file), join(dir, file));
      publishPages(dir, portfolio);
    },
  };
}

export default defineConfig({
  plugins: [react(), portfolioMedia()],
  build: { outDir: ".release", copyPublicDir: false },
  preview: {
    host: "127.0.0.1",
    strictPort: true,
    headers: Object.fromEntries(
      JSON.parse(fs.readFileSync("vercel.json", "utf8")).headers[0].headers.map(
        ({ key, value }) => [key, value],
      ),
    ),
  },
  server: {
    host: "127.0.0.1",
    strictPort: true,
    port: 5173,
    open: false,
    cors: false,
    headers: {
      "X-Frame-Options": "SAMEORIGIN",
      "Referrer-Policy": "no-referrer",
    },
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/.studio/**",
        "**/.review/**",
        "**/node_modules/.vite-temp/**",
      ],
    },
    watch: {
      ignored: [
        "**/.studio/**",
        "**/.review/**",
        "**/src/data.json",
        "**/public/artworks/**",
        "**/public/thumbs/**",
      ],
    },
  },
});
