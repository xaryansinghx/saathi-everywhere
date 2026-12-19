import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { ShieldCheck, Radio, MapPin, BellRing } from "lucide-react";
import {
  A,
  Page,
  Field,
  Toggle,
  Call,
  Hear,
  useApp,
  Group,
  Feedback,
} from "../ui";
import { age } from "../lib/store";
import { alerts, terrains } from "../../../shared/data";
import { sensitive, matchAlerts } from "../../../shared/rules";
export function Drill({ alert }) {
  const { d, patch, setSevere } = useApp(),
    [mute, setMute] = useState(false);
  useEffect(() => {
    if (mute) return;
    let ctx;
    try {
      ctx = new AudioContext();
    } catch {
      return;
    }
    const beep = () => {
      try {
        const osc = ctx.createOscillator(),
          g = ctx.createGain();
        osc.frequency.value = 580;
        g.gain.setValueAtTime(0.045, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.65);
        navigator.vibrate?.(150);
      } catch {}
    };
    beep();
    const tm = setInterval(beep, 2300);
    return () => {
      clearInterval(tm);
      ctx.close();
      navigator.vibrate?.(0);
    };
  }, [mute]);
  return (
    <div className="drill" role="alertdialog" aria-modal="true">
      <BellRing size={50} />
      <strong>
        {alert.demo ? "PRACTICE DRILL · NO REAL EMERGENCY" : alert.source}
      </strong>
      <h1>{alert.event}</h1>
      <p>{alert.instruction}</p>
      <div className="row">
        <button className="light" onClick={() => setMute(!mute)}>
          {mute ? "Resume alarm" : "Silence alarm"}
        </button>
        <button
          autoFocus
          onClick={() => {
            patch({ ack: [...(d.ack || []), alert.id] });
            setSevere(null);
          }}
        >
          Acknowledge
        </button>
      </div>
    </div>
  );
}
export function Bars() {
  return (
    <div className="bars" aria-hidden="true">
      {[
        23, 40, 53, 40, 33, 14, 7, 17, 75, 65, 88, 75, 65, 47, 33, 88, 4, 7, 9,
        14, 95, 65, 79, 37, 7, 40, 17, 20, 62, 47, 92, 72,
      ].map((n, i) => (
        <i key={i} style={{ height: n + "%", animationDelay: i * 25 + "ms" }} />
      ))}
    </div>
  );
}
export default function Alerts() {
  const { d, patch, t, r, record, toast, urgent, on, setSevere } = useApp(),
    all = [...(d.broadcasts || []), ...alerts].filter((x) => x.code === d.code),
    current = matchAlerts(all, r.code),
    [plan, set] = useState(d.plans?.[r.code] || {}),
    [report, setReport] = useState("");
  const update = (o) => set({ ...plan, ...o }),
    hazards = terrains[d.terrain].hazards;
  const check = d.events.find((e) => e.type === "checkin" && e.code === d.code);
  if (useLocation().pathname === "/alerts/plan")
    return (
      <Page
        title={t[23]}
        sub={
          r.name +
          " · Keep personal names, addresses and phone numbers out of the plan."
        }
        actions={<A to="/alerts">Sachet</A>}
      >
        <div className="dual">
          <Group title="Where to meet">
            <Field
              label="Hazard"
              options={hazards}
              value={plan.hazard || hazards[0]}
              onChange={(hazard) => update({ hazard })}
            />
            {[
              "Public meeting point",
              "Confirmed shelter",
              "Trusted contact role",
            ].map((k) => (
              <Field
                key={k}
                label={k}
                value={plan[k] || ""}
                onChange={(v) => update({ [k]: v })}
              />
            ))}
            <p>
              Confirm the shelter with your local authority. Share the meeting
              point with each member.
            </p>
          </Group>
          <Group title="Go-bag checklist">
            {[
              "Drinking water",
              "Dry food",
              "Torch and batteries",
              "Essential medicines",
              "First aid kit",
              "Copies of documents",
              d.terrain === "island"
                ? "Waterproof bag"
                : d.terrain === "desert"
                  ? "Sun protection"
                  : "Rain cover",
            ].map((k) => (
              <Toggle
                key={k}
                value={plan[k]}
                onChange={(v) => update({ [k]: v })}
              >
                {k}
              </Toggle>
            ))}
          </Group>
        </div>
        <div className="row">
          <button
            onClick={() => {
              if (sensitive.test(JSON.stringify(plan)))
                return toast("Remove private information first.");
              patch({ plans: { ...d.plans, [r.code]: plan } });
              toast("Family plan saved on this device.");
            }}
          >
            {t[24]} plan
          </button>
          <button className="light" onClick={() => print()}>
            Print plan
          </button>
          <Hear />
        </div>
      </Page>
    );
  return (
    <main className="night">
      <div className="page">
        <div className="feature">
          <div className="stack">
            <small className="eyebrow">Sachet · {r.name}</small>
            <h1>Community alerts</h1>
            <p>
              Practice with sample warnings and prepare a family plan. Check
              official alerts for current conditions.
            </p>
            <div className="row">
              <button
                className="light"
                onClick={() => {
                  record("checkin", { status: "safe" });
                  toast("Check-in saved. No emergency service contacted.");
                }}
              >
                <ShieldCheck />I am safe
              </button>
              <A to="/alerts/plan">{t[23]}</A>
            </div>
            {check && (
              <small>
                Check-in saved {age(check.at)} · No responder notified
              </small>
            )}
          </div>
          <div className="glass stat">
            <small>
              {urgent?.demo ? "Practice feed" : "Alert feed"} · {current.length}{" "}
              current
            </small>
            <h2>{urgent?.event || "No current alerts"}</h2>
            <span>{urgent?.severity || "Review saved examples"}</span>
            <Bars />
            <small>Sample intensity · 32 intervals</small>
          </div>
        </div>
        <div className="row">
          <button
            onClick={() =>
              setSevere({
                ...all.at(-1),
                id: "drill-" + r.code,
                demo: true,
                event: "Severe " + hazards[0].replace("_", " ") + " drill",
                instruction:
                  "Practise your meeting plan. Review your shelter and go-bag checklist.",
              })
            }
          >
            <Radio size={18} />
            Start drill with sound
          </button>
          <a
            className="btn light"
            href="https://sachet.ndma.gov.in/"
            target="_blank"
            rel="noreferrer"
          >
            Official alerts
          </a>
          <Call />
        </div>
        <div className="cards">
          {all.map((a) => (
            <Group title={a.event} key={a.id}>
              <span className="tag">
                {a.demo ? "Exercise · " : ""}
                {a.severity} · {a.certainty}
              </span>
              <p>{a.instruction}</p>
              <small>
                {a.source} · {r.name} · {a.urgency}
                <br />
                {Date.parse(a.expires) < Date.now()
                  ? "Expired"
                  : "Expires"}{" "}
                {new Date(a.expires).toLocaleString("en-IN")}
                <br />
                {!on ? "Offline · " : ""}Updated{" "}
                {age(d.checkedAt || a.effective)}
              </small>
              <div className="row">
                <Hear text={a.instruction} />
                <button
                  disabled={d.ack?.includes(a.id)}
                  onClick={() => patch({ ack: [...(d.ack || []), a.id] })}
                >
                  {d.ack?.includes(a.id) ? "Acknowledged" : "Acknowledge"}
                </button>
              </div>
            </Group>
          ))}
        </div>
        <div className="dual">
          <Group title="Hazard map">
            <div className="hazmap wide">
              <div>{r.stops[0]}</div>
              <span>{all[0]?.event}</span>
              <div>
                <MapPin />
                Sample shelter · {r.stops[1]}
              </div>
            </div>
            <small>Practice diagram only. Confirm real shelters locally.</small>
          </Group>
          <Group title="Hazard subscriptions">
            {hazards.map((h) => (
              <Toggle
                key={h}
                value={!d.muted?.[r.code + h]}
                onChange={(v) =>
                  patch({ muted: { ...d.muted, [r.code + h]: !v } })
                }
              >
                {h.replaceAll("_", " ")}
              </Toggle>
            ))}
            <small>Severe warnings always appear.</small>
          </Group>
        </div>
        {d.share && (
          <Group title="Ground report">
            <Field
              label="Hazard observation · no personal details"
              value={report}
              onChange={setReport}
            />
            <button
              onClick={() => {
                if (!report.trim() || sensitive.test(report))
                  return toast("Check the observation.");
                patch({ reports: [...(d.reports || []), report] });
                setReport("");
                toast("Unverified report saved privately for review.");
              }}
            >
              Save for review
            </button>
          </Group>
        )}
      </div>
    </main>
  );
}
