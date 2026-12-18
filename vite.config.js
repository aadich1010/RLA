import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { syncVersion } from "./scripts/sync-version.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Vite production configuration engineered for Hostinger Shared Hosting (public_html).
 * - Automatically synchronizes version.json on production builds when tracked source files change.
 * - Uses relative asset paths ('./') on production builds so dist/ is completely self-contained.
 * - Automatically copies public/api/, public/uploads/, public/images/, and public/.htaccess into dist/.
 * - Proxies /api and /uploads during local `npm run dev` to a local PHP dev server if running on :8000.
 */
export default defineConfig(({ command }) => {
  if (command === "build") {
    const result = syncVersion();
    if (result.updated) {
      const label = result.previousVersion
        ? `Version ${result.previousVersion} -> ${result.version}`
        : `Initialized Version ${result.version}`;
      console.log(`[auto-version] ${label}`);
    }
  }

  return {
    base: command === "build" ? "./" : "/",
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      outDir: "dist",
      assetsDir: "assets",
      emptyOutDir: true,
      sourcemap: false,
      target: "es2020",
      rollupOptions: {
        output: {
          manualChunks: {
            "react-vendor": ["react", "react-dom", "react-router-dom"],
            "charts-vendor": ["recharts"],
            "pdf-vendor": ["jspdf", "jspdf-autotable"],
            "motion-vendor": ["framer-motion"],
          },
        },
      },
    },
    server: {
      port: 5173,
      strictPort: false,
      proxy: {
        "/api": {
          target: process.env.VITE_PHP_PROXY_TARGET || "http://127.0.0.1:8787",
          changeOrigin: true,
          timeout: 20000,
          proxyTimeout: 20000,
          configure: (proxy) => {
            proxy.on("error", (_err, _req, res) => {
              if (res && !res.headersSent && typeof res.writeHead === "function") {
                res.writeHead(503, { "Content-Type": "application/json" });
                res.end(
                  JSON.stringify({
                    success: false,
                    error: "Local PHP API server is not running on port 8787.",
                  })
                );
              }
            });
          },
        },
        "/uploads": {
          target: process.env.VITE_PHP_PROXY_TARGET || "http://127.0.0.1:8787",
          changeOrigin: true,
          timeout: 3000,
          proxyTimeout: 3000,
          configure: (proxy) => {
            proxy.on("error", (_err, _req, res) => {
              if (res && !res.headersSent && typeof res.writeHead === "function") {
                res.writeHead(404);
                res.end();
              }
            });
          },
        },
      },
    },
  };
});
