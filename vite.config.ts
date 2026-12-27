import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import pkg from "./package.json" with { type: "json" };

export default defineConfig({
  // Chemins relatifs : le même build marche sur github.io/<dépôt>/ et dans le cadre d'itch.io.
  base: "./",
  plugins: [react()],
  define: { __VERSION__: JSON.stringify(pkg.version) },
  build: { outDir: "build/web", emptyOutDir: true },
});
