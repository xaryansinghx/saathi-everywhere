import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  root: "client",
  build: { outDir: "../dist/client", emptyOutDir: true },
  server: { fs: { allow: ["."] } },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "script",
      manifest: {
        name: "Saathi Everywhere",
        short_name: "Saathi",
        display: "standalone",
        theme_color: "#132d30",
        background_color: "#132d30",
        start_url: "/",
        icons: [192, 512].map((n) => ({
          src: "/saathi-" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
      workbox: {
        globPatterns: [
          "**/*.{js,css,html,webmanifest,ico,png,svg,webp,woff2,woff}",
        ],
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api/],
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],
});
