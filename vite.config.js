import { defineConfig } from "vite";
import { archivePlugin } from "./scripts/archive-plugin.mjs";

export default defineConfig({
  base: "./",
  plugins: [archivePlugin()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsInlineLimit: 12288
  }
});
