import { z } from "zod";
import { seed, aid, specialty, regions } from "../shared/data.js";
import {
  response,
  triage,
  plan,
  eligible,
  sensitive,
} from "../shared/rules.js";
import {
  HouseholdCreate,
  ChatRequest,
  CardOutput,
  SyncBatch,
  AlertInput,
  JourneyQuery,
} from "../shared/schemas.js";
import { explain, observe } from "./ai.js";
import { ingest } from "./services/alertFeed.js";
const enc = new TextEncoder(),
  hash = async (x) =>
    Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(x))),
      (c) => c.toString(16).padStart(2, "0"),
    ).join("");
const limits = new Map();
function limit(key, n, span) {
  const t = Date.now();
  if (limits.size > 4000)
    for (const [k, v] of limits) if (v.end < t) limits.delete(k);
  if (!limits.has(key) || limits.get(key).end < t)
    limits.set(key, { end: t + span, count: 0 });
  return ++limits.get(key).count > n;
}
const send = (v, status = 200, headers = {}) =>
  Response.json(v, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
export async function api(request, env, sql, ip = "guest") {
  try {
    const url = new URL(request.url),
      p = url.pathname.slice(4),
      get = request.method === "GET",
      q = Object.fromEntries(url.searchParams);
    if (
      !get &&
      request.headers.get("origin") &&
      request.headers.get("origin") !== url.origin &&
      request.headers.get("origin") !== env.APP_ORIGIN
    )
      return send({ error: "Origin not allowed" }, 403);
    if (limit(ip, 60, 900000))
      return send({ error: "Please wait a few minutes" }, 429);
    const text = get ? "" : await request.text();
    if (text.length > 3145728) return send({ error: "File too large" }, 413);
    const b = text ? JSON.parse(text) : {};
    if (p === "/health" && get)
      return send({
        ok: true,
        ai: !!env.GEMINI_API_KEY,
        sync: env.SYNC !== false,
      });
    if (env.SYNC === false && ["/household", "/sync", "/impact"].includes(p))
      return send(
        { error: "Sync is unavailable. Your records stay on this device." },
        503,
      );
    if (p === "/chat" && !get) {
      const input = ChatRequest.parse(b),
        local = response(input);
      if (!local.emergency && limit(ip + "/ai", 12, 600000))
        return send({ error: "Use device guide" }, 429);
      const result = CardOutput.parse(await explain(env, input, local));
      const stream = new ReadableStream({
        start(c) {
          for (const msg of result.steps)
            c.enqueue(
              enc.encode("event: step\ndata: " + JSON.stringify(msg) + "\n\n"),
            );
          c.enqueue(
            enc.encode("event: card\ndata: " + JSON.stringify(result) + "\n\n"),
          );
          c.close();
        },
      });
      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-store",
        },
      });
    }
    if (p === "/farm/photo" && !get) {
      const file = z
        .object({
          mimeType: z.enum(["image/jpeg", "image/webp"]),
          data: z
            .string()
            .max(2796204)
            .regex(/^[\w+/]+=*$/),
        })
        .strict()
        .parse(b);
      if (limit(ip + "/ai", 12, 600000))
        return send({ error: "Try later" }, 429);
      return send({ observation: await observe(env, file) });
    }
    if (p === "/health/triage" && !get) {
      const x = z
        .object({
          text: z.string().max(500),
          level: z.enum(["emergency", "mild", "stable", "unsure"]),
        })
        .strict()
        .parse(b);
      return send({ level: triage(x.text, x.level) });
    }
    if (p === "/mobility/plan" && !get) {
      const x = JourneyQuery.parse(b);
      return send(plan(x.code, x.from, x.to, x.access, x.start));
    }
    if (/^\/services\/\d+\/evaluate$/.test(p) && !get) {
      const ans = z.enum(["Yes", "No", "Unsure"]),
        a = z.object({ resident: ans, match: ans }).strict().parse(b);
      return send({
        result: eligible(a.resident, a.match),
        service: seed.services.find((x) => x.id === +p.split("/")[2]),
      });
    }
    if (p.startsWith("/admin/") && !get) {
      if (
        !env.ADMIN_API_KEY ||
        env.ADMIN_API_KEY.startsWith("change-me") ||
        request.headers.get("x-admin-key") !== env.ADMIN_API_KEY
      )
        return send({ error: "Admin access required" }, 403);
      const rows =
        p === "/admin/alerts/ingest"
          ? await ingest(env)
          : [AlertInput.parse(b)];
      for (const a of rows)
        await sql(
          "INSERT INTO broadcasts (id,body) VALUES (?,?) ON CONFLICT(id) DO NOTHING",
          [a.id, JSON.stringify(a)],
        );
      return send({ accepted: rows.length });
    }
    if (p === "/alerts" && get) {
      const broadcasts = (await sql("SELECT body FROM broadcasts", [])).map(
        (x) => JSON.parse(x.body),
      );
      return send(
        [...broadcasts, ...seed.alerts].filter(
          (x) => !q.region || x.code === q.region,
        ),
      );
    }
    if (get && p === "/packs/core")
      return send({
        services: seed.services,
        alerts: seed.alerts,
        facilities: seed.facilities,
        schemes: seed.schemes,
      });
    if (get && p.startsWith("/packs/terrain/"))
      return send(regions.filter((r) => r.terrain === p.split("/").pop()));
    if (get && p.startsWith("/packs/grade/"))
      return send(seed.lessons.filter((l) => l.grade === +p.split("/").pop()));
    if (get && p === "/search") {
      const term = z.string().min(1).max(90).parse(q.q);
      if (sensitive.test(term)) return send([]);
      return env.PG
        ? send(
            await sql(
              "SELECT title,body FROM knowledge_chunks WHERE tsv @@ plainto_tsquery('simple',?) LIMIT 15",
              [term],
            ),
          )
        : send(
            seed.knowledge.filter((k) =>
              (k.title + " " + k.body)
                .toLowerCase()
                .includes(term.toLowerCase()),
            ),
          );
    }
    if (get) {
      const [_, key, id, detail] = p.split("/");
      const sets = {
        ...seed,
        learn: seed.lessons,
        health: id === "specialties" ? specialty : aid,
        stops: regions.flatMap((r) =>
          r.stops.map((name) => ({ code: r.code, name })),
        ),
      };
      if (Object.hasOwn(sets, key) && Array.isArray(sets[key])) {
        let list = sets[key].filter(
          (x) =>
            (!q.region || x.code === q.region) &&
            (!q.grade || x.grade === +q.grade) &&
            (!q.category || x.category === q.category),
        );
        let fid = key === "learn" && id === "lessons" ? detail : id;
        return send(
          /^\d+$/.test(fid) ? list.find((x) => x.id === +fid) || null : list,
        );
      }
    }
    const now = Date.now(),
      ttl = 30 * 86400000;
    if (p === "/household" && request.method === "POST") {
      const x = HouseholdCreate.parse(b);
      if (!regions.some((r) => r.code === x.code && r.terrain === x.terrain))
        return send({ error: "Invalid region" }, 400);
      const id = crypto.randomUUID(),
        token = crypto.randomUUID() + crypto.randomUUID(),
        csrf = await hash("sync/" + token);
      await sql(
        "INSERT INTO households (id,region_code,terrain,language,consent_sync,consent_mitra_share) VALUES (?,?,?,?,?,?)",
        [
          id,
          x.code,
          x.terrain,
          x.language,
          env.PG ? true : 1,
          env.PG ? x.share : Number(x.share),
        ],
        id,
      );
      await sql(
        "INSERT INTO app_sessions(token,household_id,expires) VALUES(?,?,?)",
        [await hash(token), id, now + ttl],
      );
      return send({ csrf }, 201, {
        "Set-Cookie":
          "saathi=" +
          token +
          "; HttpOnly; SameSite=Strict; Max-Age=2592000; Path=/api" +
          (url.protocol === "https:" ? "; Secure" : ""),
      });
    }
    const token = request.headers
      .get("cookie")
      ?.match(/(?:^|; )saathi=([a-f0-9-]+)/)?.[1];
    if (
      !token ||
      request.headers.get("x-household-token") !== (await hash("sync/" + token))
    )
      return send({ error: "Household session required" }, 401);
    const digest = await hash(token),
      id = (
        await sql(
          "SELECT household_id FROM app_sessions WHERE token=? AND expires>?",
          [digest, now],
        )
      )[0]?.household_id;
    if (!id) return send({ error: "Session expired" }, 401);
    if (p === "/household" && request.method === "DELETE") {
      await sql("DELETE FROM households WHERE id=?", [id], id);
      return send({ deleted: true }, 200, {
        "Set-Cookie":
          "saathi=; Max-Age=0; Path=/api; HttpOnly; SameSite=Strict",
      });
    }
    if (p === "/sync" && request.method === "POST") {
      const items = SyncBatch.parse(b);
      for (const item of items)
        await sql(
          "INSERT INTO sync_events (household_id,item_key,body) VALUES (?,?,?) ON CONFLICT(household_id,item_key) DO NOTHING",
          [id, item.key, JSON.stringify(item)],
          id,
        );
      await sql("UPDATE app_sessions SET expires=? WHERE token=?", [
        now + ttl,
        digest,
      ]);
      return send({ accepted: items.length });
    }
    if (p === "/impact" && get)
      return send(
        (
          await sql(
            "SELECT body FROM sync_events WHERE household_id=?",
            [id],
            id,
          )
        ).map((x) => JSON.parse(x.body).type),
      );
    return send({ error: "Unknown request" }, 404);
  } catch (e) {
    if (e instanceof z.ZodError || e instanceof SyntaxError)
      return send(
        {
          error: "Check your entries",
          fields: e.issues?.map((x) => x.path) || [],
        },
        400,
      );
    return send({ error: "Service unavailable. Use the device guide." }, 503);
  }
}
