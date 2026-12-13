import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  base: "/gchq-2026-train-loop/",
  resolve: {
    alias: {
      "@app": path.resolve(root, "src"),
      "node:module": path.resolve(root, "src/shims/node-module-stub.ts"),
    },
  },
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
