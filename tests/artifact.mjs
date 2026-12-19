import fs from "node:fs";
import { strict as assert } from "node:assert";
import worker from "../dist/server/index.js";
const run = (path) =>
  worker.fetch(new Request("https://site.invalid" + path), {});
const sw = await (await run("/sw.js")).text();
const page = await (await run("/")).text();
for (const route of [
  "/learn",
  "/farm",
  "/health",
  "/alerts",
  "/chat",
  "/mobility",
  "/services",
])
  assert.equal(await (await run(route)).text(), page);
for (const path of fs.readdirSync("dist/client", { recursive: true })) {
  const f = "dist/client/" + path;
  if (!fs.statSync(f).isFile()) continue;
  const content = fs.readFileSync(f);
  const res = await run("/" + path);
  assert.ok(
    Buffer.from(await res.arrayBuffer()).equals(content),
    "Bad asset " + path,
  );
  if (
    /\.(js|html|woff2|css|webp)$/.test(path) &&
    !path.startsWith("workbox-") &&
    path !== "sw.js"
  )
    assert.ok(sw.includes(path), "Offline cache missing " + path);
  if (path.endsWith(".js"))
    assert.ok(
      !content.includes("GEMINI_API_KEY"),
      "Server secret reference in " + path,
    );
}
console.log(
  "All local app files match the worker responses, client secret scan clear and required assets present in the precache manifest.",
);
