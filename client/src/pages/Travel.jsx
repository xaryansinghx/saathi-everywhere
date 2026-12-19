import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import {
  A,
  Field,
  Toggle,
  Group,
  Page,
  Modal,
  Call,
  Hear,
  useApp,
  Schemes,
  Feedback,
} from "../ui";
import { age } from "../lib/store";
import { routes, dateStr, clock, mode } from "../../../shared/data";
import { plan } from "../../../shared/rules";
import { Accessibility, TriangleAlert } from "lucide-react";
export default function Travel() {
  const { r, d, t, toast, urgent, record } = useApp(),
    [from, setFrom] = useState(r.stops[0]),
    [to, setTo] = useState(r.stops[2]),
    [date, setDate] = useState(dateStr()),
    [access, set] = useState(false),
    [results, show] = useState(null),
    [sos, alert] = useState(false),
    [time, start] = useState("05:00");
  if (useLocation().pathname.endsWith("accessibility"))
    return (
      <Page
        title="Accessible journeys"
        actions={<A to="/mobility">Route finder</A>}
      >
        <Group title="Travel with assistance">
          <p>
            Turn on accessible vehicles in the planner. Check ramp access,
            boarding help and the vehicle with the operator before leaving.
          </p>
          <p>
            Use Listen to hear a journey. Large text and high contrast are
            available in settings.
          </p>
          <div className="row">
            <A to="/settings">Settings</A>
            <A to="/services/20">Disability certificate</A>
          </div>
        </Group>
        <Schemes domain="mobility" />
      </Page>
    );
  const reports = d.events.filter(
    (e) =>
      e.type === "status" && e.code === r.code && Date.now() - e.at < 10800000,
  );
  function board(l) {
    const key = l.id + "-" + l.depart + "-" + date,
      latest = reports.find((e) => e.data.trip === key);
    return (
      <div key={key} className="listitem wide">
        <h3>
          {clock(l.depart)} – {clock(l.arrive)} · {l.via}
        </h3>
        <p>
          {l.from} to {l.to} · ₹{l.fare}{" "}
          {l.wait > 0 ? " · " + l.wait + " min transfer" : ""}
        </p>
        <small>
          {l.accessible ? "Ramp or boarding assistance" : "Access unconfirmed"}{" "}
          ·{" "}
          {latest
            ? latest.data.status + " · " + age(latest.at)
            : "No fresh reports"}
        </small>
        <div className="row">
          {["Departed", "Delayed", "Cancelled", "Arrived"].map((status) => (
            <button
              key={status}
              className="light"
              onClick={() => {
                record("status", { trip: key, status });
                toast("Status saved for three hours.");
              }}
            >
              {status}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <main className="travel">
      <div className="journey">
        <div className="page">
          <small>GATI · {r.name}</small>
          <h1>{t[20]}</h1>
          <p>{mode(r)} connections and transfer times · Sample timetables</p>
          <form
            className="planner"
            onSubmit={(e) => {
              e.preventDefault();
              if (from === to) return toast("Choose two different stops.");
              show(
                plan(
                  r.code,
                  from,
                  to,
                  access,
                  +time.split(":")[0] * 60 + +time.split(":")[1],
                ),
              );
            }}
          >
            <Field
              label="From"
              options={r.stops}
              value={from}
              onChange={(v) => {
                setFrom(v);
                show(null);
              }}
            />
            <Field
              label="To"
              options={r.stops}
              value={to}
              onChange={(v) => {
                setTo(v);
                show(null);
              }}
            />
            <Field
              label="Travel date"
              type="date"
              min={dateStr()}
              required
              value={date}
              onChange={(v) => {
                setDate(v);
                show(null);
              }}
            />
            <Field
              label="Leave after"
              type="time"
              value={time}
              required
              onChange={(v) => {
                start(v);
                show(null);
              }}
            />
            <button className="gold">Find routes</button>
            <Toggle
              value={access}
              onChange={(v) => {
                set(v);
                show(null);
              }}
            >
              Accessible vehicles only
            </Toggle>
          </form>
        </div>
      </div>
      <div className="page">
        {urgent && (
          <div className="note">
            <TriangleAlert size={18} /> {urgent.demo ? "Sample hazard · " : ""}
            {urgent.event} · {urgent.instruction}{" "}
            <a href="/alerts">View alerts</a>
          </div>
        )}
        {results && (
          <>
            <h2>
              {results.length
                ? results.length + " journeys"
                : "No matching journey. Try an earlier time or another stop."}
            </h2>
            {results.map((j) => {
              const text = j.steps
                .map(
                  (l) =>
                    l.via +
                    " at " +
                    clock(l.depart) +
                    " from " +
                    l.from +
                    " to " +
                    l.to,
                )
                .join(". ");
              return (
                <Group
                  key={text}
                  title={
                    j.minutes +
                    " min · ₹" +
                    j.cost +
                    " · " +
                    (j.steps.length - 1) +
                    " transfer(s)"
                  }
                >
                  {j.steps.map(board)}
                  <div className="row">
                    <Hear text={text} />
                    <button
                      onClick={() => {
                        record("assistance", { route: j.steps[0].id, date });
                        toast(
                          "Request saved. Contact your operator directly to confirm.",
                        );
                      }}
                    >
                      Save assistance request
                    </button>
                    <button
                      className="light"
                      onClick={async () => {
                        try {
                          const summary =
                            "Sample itinerary · " + date + " · " + text;
                          if (navigator.share)
                            await navigator.share({ text: summary });
                          else {
                            await navigator.clipboard.writeText(summary);
                            toast("Itinerary copied");
                          }
                        } catch {
                          toast("Sharing cancelled or unavailable.");
                        }
                      }}
                    >
                      Share trip
                    </button>
                  </div>
                </Group>
              );
            })}
            <Feedback type="travel" />
          </>
        )}
        <h2>Local timetable</h2>
        <div className="dual">
          {routes
            .filter((x) => x.code === r.code)
            .map((x) => (
              <Group key={x.id} title={x.name}>
                <span className="tag">
                  {x.via} · {x.duration} min · ₹{x.fare}
                </span>
                <b>{x.times.map(clock).join(" · ")}</b>
                <p>{x.note}</p>
                <small>
                  {x.accessible
                    ? "Boarding assistance available"
                    : "Check vehicle accessibility"}
                </small>
              </Group>
            ))}
        </div>
        <div className="row">
          <A to="/mobility/accessibility">
            <Accessibility />
            Accessibility hub
          </A>
          <button className="danger" onClick={() => alert(true)}>
            SOS
          </button>
        </div>
        {sos && (
          <Modal title="Emergency help" close={() => alert(false)}>
            <p>
              Call 112 for emergency assistance in India. Saving a local SOS
              note will not dispatch help or notify anyone.
            </p>
            <Call />
            <button
              className="light"
              onClick={() => {
                record("sos", { region: r.code });
                alert(false);
                toast("SOS note saved. No one was notified.");
              }}
            >
              Save region note · {r.name}
            </button>
          </Modal>
        )}
      </div>
    </main>
  );
}
