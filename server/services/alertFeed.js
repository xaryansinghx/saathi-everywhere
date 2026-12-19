import { XMLParser } from "fast-xml-parser";
import { AlertInput } from "../../shared/schemas.js";
export async function ingest(env) {
  const url = new URL(env.ALERT_FEED_URL);
  if (
    url.protocol !== "https:" ||
    !env.ALERT_SOURCE_ALLOWLIST?.split(",")
      .map((s) => s.trim())
      .includes(url.hostname)
  )
    throw Error();
  const res = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(9000),
  });
  const raw = await res.text();
  if (!res.ok || raw.length > 1000000 || /<!DOCTYPE/i.test(raw)) throw Error();
  const data = raw.trim().startsWith("<")
    ? new XMLParser({ processEntities: false, removeNSPrefix: true }).parse(raw)
        .alert
    : JSON.parse(raw);
  return [data]
    .flat()
    .slice(0, 50)
    .map((x) => {
      const v = x.info || x;
      return AlertInput.parse({
        id: crypto.randomUUID(),
        code: v.code || v.area?.geocode?.value,
        event: v.event,
        source: url.hostname,
        severity: v.severity.toLowerCase(),
        urgency: v.urgency,
        certainty: v.certainty,
        effective: v.effective || x.sent,
        expires: v.expires,
        instruction: v.instruction,
      });
    });
}
