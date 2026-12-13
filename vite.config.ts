import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  base: "/gchq-2026-train-loop/",
  assetsInclude: ["**/*.wasm"],
  optimizeDeps: {
    // Prebundling breaks `new URL("cadical.wasm", import.meta.url)` (fetches index.html).
    exclude: ["cadical-wasm"],
  },
  build: { outDir: "dist" },
  test: {
    environment: "node",
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
});
