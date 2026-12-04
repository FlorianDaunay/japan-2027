import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import pkg from "./package.json" with { type: "json" };

export default defineConfig({
  base: "./",
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: {
    chunkSizeWarningLimit: 1200, // maplibre-gl ships inside the app, it is never downloaded
    rollupOptions: { output: { manualChunks: { vendor: ["react", "react-dom", "react-router-dom", "zustand"], map: ["maplibre-gl"] } } },
  },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
