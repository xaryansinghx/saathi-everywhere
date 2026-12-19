import fs from "node:fs";
import { build } from "esbuild";
let files = {};
for (let path of fs.readdirSync("dist/client", { recursive: true })) {
  const full = "dist/client/" + path;
  if (!fs.statSync(full).isFile()) continue;
  const type = {
    js: "text/javascript",
    txt: "text/plain",
    css: "text/css",
    html: "text/html; charset=utf-8",
    png: "image/png",
    webp: "image/webp",
    woff2: "font/woff2",
    woff: "font/woff",
    svg: "image/svg+xml",
    webmanifest: "application/manifest+json",
  }[path.split(".").pop()];
  if (type) files["/" + path] = [type, fs.readFileSync(full, "base64")];
}
await build({
  entryPoints: ["server/worker.js"],
  outfile: "dist/server/index.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  minify: true,
  plugins: [
    {
      name: "assets",
      setup(b) {
        b.onResolve({ filter: /assets\.json$/ }, () => ({
          path: "files",
          namespace: "data",
        }));
        b.onLoad({ filter: /.*/, namespace: "data" }, () => ({
          loader: "json",
          contents: JSON.stringify(files),
        }));
      },
    },
  ],
});
