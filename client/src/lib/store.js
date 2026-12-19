import { openDB } from "idb";
import { seed } from "../../../shared/data.js";
import { useEffect, useState } from "react";
export const packs = Object.fromEntries(
  Object.entries(
    import.meta.glob("../i18n/*.json", { eager: true, import: "default" }),
  ).map(([s, v]) => [s.split("/").pop().slice(0, -5), v]),
);
const db = openDB("saathi-everywhere", 1, {
  upgrade(db) {
    db.createObjectStore("local");
  },
});
export const read = async (k) => (await db).get("local", k);
export const write = async (k, v) => (await db).put("local", v, k);
export const remove = async (k) => (await db).delete("local", k);
export async function cachePacks() {
  const { lessons, regions, routes, crops, market, ...core } = seed;
  const data = {
    core,
    ...Object.fromEntries(
      Array.from({ length: 12 }, (_, i) => [
        "grade" + (i + 1),
        lessons.filter((l) => l.grade === i + 1),
      ]),
    ),
  };
  for (const t of Object.keys(seed.terrains)) {
    const rr = regions.filter((x) => x.terrain === t);
    data[t] = {
      regions: rr,
      routes: routes.filter((l) => rr.some((r) => r.code === l.code)),
      crops: crops.filter((c) => c.terrain === t),
      market: market.filter((l) => rr.some((r) => r.code === l.code)),
    };
  }
  let total = 0;
  for (const [k, v] of Object.entries(data)) {
    const bytes = new TextEncoder().encode(JSON.stringify(v));
    total += bytes.length;
    const hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    ).join(".");
    if ((await read("pack:" + k))?.hash !== hash)
      await write("pack:" + k, { hash, v });
  }
  return total;
}
export const post = async (path, payload, token, method = "POST") => {
  const res = await fetch("/api/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "x-household-token": token } : {}),
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw Error(String(res.status));
  return res.json();
};
export function useOnline() {
  const [on, set] = useState(navigator.onLine);
  useEffect(() => {
    const change = () => set(navigator.onLine);
    for (const n of ["online", "offline"]) window.addEventListener(n, change);
    return () => {
      for (const n of ["online", "offline"])
        window.removeEventListener(n, change);
    };
  }, []);
  return on;
}
export function say(text, lang = "en", toast = () => {}) {
  if (!window.speechSynthesis)
    return toast(
      "Audio is unavailable on this device. Read the text on screen.",
    );
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
    return;
  }
  const s = new SpeechSynthesisUtterance(text);
  s.lang = lang + "-IN";
  s.rate = 0.94;
  s.onerror = (e) => {
    if (!["interrupted", "canceled"].includes(e.error))
      toast("This voice is unavailable. Try a different language.");
  };
  speechSynthesis.speak(s);
}
export const displayDate = (t) =>
  new Date(t).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const age = (t) => {
  let n = Math.max(0, Math.floor((Date.now() - new Date(t)) / 60000));
  return n < 1
    ? "just now"
    : n < 60
      ? n + " min ago"
      : n < 1440
        ? Math.floor(n / 60) + " h ago"
        : Math.floor(n / 1440) + " d ago";
};
