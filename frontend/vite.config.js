import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { visualizer } from "rollup-plugin-visualizer";

const isAnalyze = process.env.ANALYZE === "true";

export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
        isAnalyze &&
            visualizer({
                filename: "../submission/bundle-stats.html",
                title: "UserHub Production Bundle Analysis",
                gzipSize: true,
                brotliSize: true,
                template: "treemap",
                open: false,
            }),
    ].filter(Boolean),
    server: {
        port: 5173,
        proxy: {
            "/api": {
                target: "http://localhost:5000",
                changeOrigin: true,
            },
        },
    },
    preview: {
        port: 4173,
        strictPort: true,
    },
    build: {
        target: "es2020",
        outDir: "dist",
        minify: "esbuild",
        cssMinify: true,
        sourcemap: false,
        chunkSizeWarningLimit: 500,
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (id.includes("node_modules")) {
                        if (
                            id.includes("/react/") ||
                            id.includes("/react-dom/") ||
                            id.includes("/react-router") ||
                            id.includes("/scheduler/")
                        ) {
                            return "react-vendor";
                        }
                        if (id.includes("/axios/")) {
                            return "http-vendor";
                        }
                        if (id.includes("/lucide-react/")) {
                            return "icons-vendor";
                        }
                    }
                    return undefined;
                },
            },
        },
    },
    test: {
        globals: true,
        environment: "jsdom",
        setupFiles: "./src/tests/setup.js",
        css: true,
    },
});
