import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { discAudio } from "./vite.disc-audio.mjs";

export default defineConfig({
  plugins: [discAudio(), react()],
  server: {
    host: "0.0.0.0",
    port: 5174,
    strictPort: true
  }
});
