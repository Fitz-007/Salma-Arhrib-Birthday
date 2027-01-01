import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { discAudio } from "./vite.disc-audio.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

// After the build, list every file in dist/ into precache-manifest.json and stamp
// a fresh version into sw.js. The service worker reads the manifest on install to
// precache the whole app for offline use; the new version makes each deploy a new
// worker, so phones update to the latest automatically.
function offlinePrecache() {
  return {
    name: "offline-precache",
    apply: "build" as const,
    closeBundle() {
      const dist = path.join(rootDir, "dist");
      if (!fs.existsSync(dist)) return;

      const files: string[] = [];
      (function walk(dir: string) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) walk(full);
          else files.push("/" + path.relative(dist, full).split(path.sep).join("/"));
        }
      })(dist);

      const version = Date.now().toString(36);
      // Don't precache the worker, the manifest itself, or the Android asset links
      // (Android fetches assetlinks.json natively, outside the service worker).
      const precache = files.filter(
        (f) => f !== "/sw.js" && f !== "/precache-manifest.json" && !f.startsWith("/.well-known/")
      );
      fs.writeFileSync(
        path.join(dist, "precache-manifest.json"),
        JSON.stringify({ version, files: precache })
      );

      const swPath = path.join(dist, "sw.js");
      if (fs.existsSync(swPath)) {
        fs.writeFileSync(swPath, fs.readFileSync(swPath, "utf8").replaceAll("__BUILD__", version));
      }
    },
  };
}

export default defineConfig({
  plugins: [discAudio(), react(), offlinePrecache()],
  server: {
    host: "0.0.0.0",
    port: 5174,
    strictPort: true
  }
});
