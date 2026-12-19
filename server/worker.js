import { api } from "./api.js";
import files from "./assets.json" with { type: "json" };
export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
    if (path.startsWith("/api/"))
      return api(
        req,
        env,
        async (q, args) =>
          (
            await env.DB.prepare(q)
              .bind(...args)
              .all()
          ).results,
        req.headers.get("cf-connecting-ip") || "guest",
      );
    const f = files[path] || files["/index.html"];
    return new Response(
      Uint8Array.from(atob(f[1]), (c) => c.charCodeAt(0)),
      {
        headers: {
          "Content-Type": f[0],
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "no-referrer",
          "Cache-Control": path.startsWith("/assets/")
            ? "public, max-age=31536000, immutable"
            : "no-cache",
          "Content-Security-Policy":
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'",
        },
      },
    );
  },
};
