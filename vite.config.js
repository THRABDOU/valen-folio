import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  build: { outDir: ".release" },
  preview: { host: "127.0.0.1", strictPort: true },
  server: {
    host: "127.0.0.1",
    strictPort: true,
    port: 5173,
    open: false,
    cors: false,
    headers: { "X-Frame-Options": "SAMEORIGIN", "Referrer-Policy": "no-referrer" },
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
