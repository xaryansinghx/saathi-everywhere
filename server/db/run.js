import "dotenv/config";
import { readFileSync } from "node:fs";
import { seed as s, clock } from "../../shared/data.js";
import { fileURLToPath } from "node:url";
export function connectionForPostgres(connectionString) {
  const url = new URL(connectionString);
  if (!url.hostname.endsWith(".pooler.supabase.com")) return connectionString;
  url.searchParams.set("sslmode", "verify-full");
  url.searchParams.set(
    "sslrootcert",
    fileURLToPath(new URL("./supabase-root-2021.crt", import.meta.url)),
  );
  return url.href;
}
export async function database(
  connectionString = process.env.DATABASE_URL,
  dir = ".pgdata",
) {
  if (connectionString) {
    const { Pool } = await import("pg");
    const pool = new Pool({
      connectionString: connectionForPostgres(connectionString),
      max: 4,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 10000,
    });
    pool.on("error", () =>
      console.error("Database connection was interrupted"),
    );
    return {
      query: (...args) => pool.query(...args),
      exec: (sql) => pool.query(sql),
      transaction: async (fn) => {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          await client.query("SET LOCAL search_path TO saathi, pg_catalog");
          const result = await fn(client);
          await client.query("COMMIT");
          return result;
        } catch (e) {
          await client.query("ROLLBACK");
          throw e;
        } finally {
          client.release();
        }
      },
      close: () => pool.end(),
    };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite(dir);
  await db.exec("SET search_path TO saathi, pg_catalog");
  return db;
}
export async function migrate(db) {
  if (
    (await db.query("select to_regclass('saathi.households') as h")).rows[0].h
  )
    return;
  let sql = ["schema", "rls"]
    .map((n) =>
      readFileSync(new URL("./" + n + ".sql", import.meta.url), "utf8"),
    )
    .join("\n");
  await db.exec("BEGIN;" + sql + "COMMIT;");
}
export async function populate(db) {
  await db.transaction(async (tx) => {
    if ((await tx.query("select code from regions limit 1")).rows.length)
      return;
    async function put(table, obj) {
      const fields = Object.keys(obj);
      await tx.query(
        "INSERT INTO " +
          table +
          " (" +
          fields.join(",") +
          ") VALUES (" +
          fields.map((_, i) => "$" + (i + 1)).join(",") +
          ")",
        Object.values(obj),
      );
    }
    const json = JSON.stringify;
    for (let { code, name, terrain, language } of s.regions)
      await put("regions", {
        code,
        name,
        terrain,
        default_language: language,
        hazards: s.terrains[terrain].hazards,
      });
    for (let k of s.knowledge) await put("knowledge_chunks", k);
    for (let l of s.lessons) {
      const { id, title, subject, grade, cards, questions, recap } = l,
        concept_id = "L" + id;
      await put("subjects", { id, grade, name: subject });
      await put("chapters", { id, subject_id: id, title, position: 1 });
      await put("lessons", {
        id,
        title,
        chapter_id: id,
        concept_id,
        cards: json(cards),
        recap,
        audio_script: cards.join(" "),
        size_bytes: Buffer.byteLength(json(l)),
        teacher_reviewed: true,
      });
      for (const {
        qtype,
        stem,
        options,
        answer,
        hints,
        explanation,
      } of questions)
        await put("questions", {
          lesson_id: id,
          concept_id,
          qtype,
          stem,
          options: json(options),
          answer: json(answer),
          hint1: hints[0],
          hint2: hints[1],
          hint3: hints[2],
          explanation,
        });
    }
    for (let x of s.schools)
      await put("schools", {
        id: x.id,
        name: x.name,
        region_code: x.code,
        school_type: x.type,
        grades_from: x.grades[0],
        grades_to: x.grades[1],
        medium: x.medium,
        facilities: x.features.split(" · "),
        travel_mode: x.via,
        travel_minutes: x.travel,
      });
    for (let x of s.facilities)
      await put("facilities", {
        id: x.id,
        name: x.name,
        region_code: x.code,
        ftype: ["subcentre", "phc", "chc", "district_hospital"][(x.id - 1) % 4],
        specialties: x.services,
        hours: x.hours,
        access_note: x.access,
        travel_minutes: x.travel,
        travel_mode: x.via,
        accessible: x.access.startsWith("Ramp"),
      });
    for (let [i, r] of s.regions.entries())
      for (let [j, name] of r.stops.entries())
        await put("transport_stops", {
          id: 3 * i + j + 1,
          name,
          region_code: r.code,
          kind: "stop",
        });
    for (let x of s.routes) {
      const from_stop = Math.floor((x.id - 1) / 2) * 3 + 1 + ((x.id - 1) % 2);
      await put("transport_routes", {
        id: x.id,
        name: x.name,
        region_code: x.code,
        mode: x.via,
        accessible_vehicle: x.accessible_vehicle || x.accessible,
        fare: x.fare,
        stop_ids: [from_stop, from_stop + 1],
      });
      for (let n of x.times)
        await put("departures", {
          route_id: x.id,
          from_stop,
          depart_time: clock(n),
          days: [1, 2, 3, 4, 5, 6, 7],
          duration_min: x.duration,
        });
    }
    for (let { code, demo, ...a } of s.alerts)
      await put("alerts", {
        ...a,
        severity: a.severity.toLowerCase(),
        hazard: a.event.split(" ")[0],
        region_code: code,
        area_desc: s.regions.find((r) => r.code === code).name,
        verified: false,
      });
    for (let x of s.services)
      await put("civic_services", {
        id: x.id,
        name: x.name,
        category: x.category,
        questions: json([x.question]),
        rules: json({ yes: true }),
        documents: json(x.docs),
        office_role: x.office,
        fee: x.fee,
        typical_days: x.days,
        steps: json(x.steps),
        source_url: "https://services.india.gov.in/",
      });
    for (let x of s.market)
      await put("market_prices", {
        market_name: x.place,
        region_code: x.code,
        commodity: x.name,
        price_per_unit: x.price,
        unit: x.unit,
        updated_on: x.date,
        source: "Training sample",
      });
    for (let x of s.schemes)
      await put("schemes", {
        id: x.id,
        name: x.name,
        domain: x.domain,
        rules: json({ ask: x.ask }),
        apply_at: x.office,
        source_url: "https://www.myscheme.gov.in/",
      });
    for (let x of s.crops)
      await put("crop_calendars", {
        crop: x.name,
        terrains: [x.terrain],
        stages: json(x.days),
        source_name: "Saathi training calendar",
        source_url: "https://icar.gov.in/",
      });
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const db = await database();
  try {
    await migrate(db);
    if (process.argv[2] === "seed") await populate(db);
    console.log("Database ready");
  } finally {
    await db.close();
  }
}
