import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { database, migrate, populate } from "./db/run.js";
import { api } from "./api.js";
import { fileURLToPath } from "node:url";
export const postgres =
  (db) =>
  async (query, args = [], id) =>
    db.transaction(async (tx) => {
      if (id) {
        await tx.query("SET LOCAL ROLE saathi_app");
        await tx.query("SELECT set_config('app.household_id',$1,true)", [id]);
      }
      let i = 0;
      return (
        await tx.query(
          query.replace(/\?/g, () => "$" + ++i),
          args,
        )
      ).rows;
    });
export function createApp(db, dev = false) {
  const app = express();
  if (process.env.RENDER === "true") app.set("trust proxy", 1);
  let lastIssue;
  app.get("/healthz", async (_req, res) => {
    try {
      if (db) {
        const rows = await postgres(db)("SELECT 1 FROM regions LIMIT 1");
        if (!rows.length) throw new Error("Reference data is missing");
      }
      lastIssue = undefined;
      res.status(200).json({ ok: true, sync: !!db });
    } catch (error) {
      const reason = /^[A-Z0-9_]{3,55}$/.test(error?.code || "")
        ? error.code
        : /timeout/i.test(error?.message)
          ? "TIMEOUT"
          : "UNAVAILABLE";
      if (lastIssue !== reason)
        console.error("Database health check failed", reason);
      lastIssue = reason;
      res.status(503).json({ ok: false });
    }
  });
  app.use(
    helmet({
      contentSecurityPolicy: dev
        ? false
        : {
            directives: {
              "script-src": ["'self'"],
              "img-src": ["'self'", "data:", "blob:"],
              "style-src": ["'self'", "'unsafe-inline'"],
            },
          },
      crossOriginEmbedderPolicy: false,
    }),
  );
  if (process.env.APP_ORIGIN)
    app.use(cors({ origin: process.env.APP_ORIGIN, credentials: true }));
  app.use(
    "/api",
    rateLimit({ windowMs: 900000, limit: 60 }),
    express.text({ limit: "3mb", type: "*/*" }),
    async (req, res) => {
      const url =
        (req.get("x-forwarded-proto") === "https" ? "https" : req.protocol) +
        "://" +
        req.get("host") +
        req.originalUrl;
      const r = await api(
        new Request(url, {
          method: req.method,
          headers: req.headers,
          body: ["GET", "HEAD"].includes(req.method)
            ? undefined
            : typeof req.body === "string"
              ? req.body
              : "",
        }),
        { ...process.env, PG: !!db, SYNC: !!db },
        db
          ? postgres(db)
          : async (query) => {
              if (query === "SELECT body FROM broadcasts") return [];
              throw new Error("Storage is not configured");
            },
        req.ip,
      );
      r.headers.forEach((v, k) => res.set(k, v));
      res.status(r.status).send(Buffer.from(await r.arrayBuffer()));
    },
  );
  return app;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dev = process.argv.includes("--dev"),
    apiOnly = process.env.API_ONLY === "true",
    db = apiOnly && !process.env.DATABASE_URL ? null : await database();
  if (db && !process.env.DATABASE_URL) {
    await migrate(db);
    await populate(db);
  }
  const app = createApp(db, dev);
  if (dev)
    app.use(
      (
        await (
          await import("vite")
        ).createServer({
          server: { middlewareMode: true, hmr: false, allowedHosts: true },
        })
      ).middlewares,
    );
  else if (!apiOnly)
    app
      .use(express.static("dist/client"))
      .get("*", (req, res) =>
        res.sendFile("dist/client/index.html", { root: process.cwd() }),
      );
  app.listen(+process.env.PORT || 3000, "0.0.0.0", () =>
    console.log("Saathi ready"),
  );
}
