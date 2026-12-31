import { readdirSync } from "node:fs";
import { resolve, dirname, extname, basename } from "node:path";
import { normalizePath } from "vite";

const virtualId = "virtual:disc-audio";
const resolvedId = "\0" + virtualId;
const extensions = new Set([".mp3", ".wav", ".m4a", ".aac", ".ogg", ".opus", ".flac", ".webm"]);

// Discover local recordings during development and production builds.
export function discAudio() {
  const folder = resolve(process.cwd(), "public/music");
  const normalizedFolder = normalizePath(folder);
  return {
    name: "disc-audio",
    resolveId(id) { if (id === virtualId) return resolvedId; },
    load(id) {
      if (id !== resolvedId) return;
      let files = [];
      try { files = readdirSync(folder, { withFileTypes: true }).filter(f => f.isFile()).map(f => f.name).sort(); } catch {}
      const tracks = {};
      for (const file of files) {
        const ext = extname(file).toLowerCase();
        if (!extensions.has(ext)) continue;
        const id = basename(file, extname(file)).toLowerCase();
        if (!tracks[id]) tracks[id] = `/music/${encodeURIComponent(file)}`;
      }
      return `export default ${JSON.stringify(tracks)};`;
    },
    configureServer(server) {
      const refresh = file => {
        if (normalizePath(dirname(file)) !== normalizedFolder || !extensions.has(extname(file).toLowerCase())) return;
        const mod = server.moduleGraph.getModuleById(resolvedId);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.add(folder);
      server.watcher.on("add", refresh).on("unlink", refresh).on("change", refresh);
    },
  };
}
