import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { A, Field, Toggle, Group, Page, Hear, Feedback, useApp } from "../ui";
import { services, dateStr } from "../../../shared/data";
import { eligible, sensitive } from "../../../shared/rules";
import { Bars } from "./Alerts";
const ladder = [
  "Gram panchayat",
  "Block office",
  "District grievance cell",
  "State portal",
];
function Complaint() {
  const { d, patch, toast } = useApp(),
    [topic, set] = useState(""),
    [office, choose] = useState(ladder[0]),
    [facts, write] = useState(""),
    [date, when] = useState(""),
    [body, edit] = useState(""),
    [ok, confirm] = useState(false),
    items = d.complaints || [];
  const save = () => {
    if (sensitive.test(body) || !body.trim())
      return toast("Remove private details or enter a draft.");
    patch({
      complaints: [
        { office, body, date: dateStr(), status: "Confirmed locally" },
        ...items,
      ],
    });
    edit("");
    confirm(false);
    toast("Confirmed on this device. Nothing was filed externally.");
  };
  return (
    <Page
      title="Grievance desk"
      actions={<A to="/services">Services</A>}
      sub="Write the facts without private details. Review and confirm your draft before export."
    >
      {!body ? (
        <Group title="Describe the issue">
          <Field label="Topic" value={topic} onChange={set} />
          <Field
            label="Office"
            options={ladder}
            value={office}
            onChange={choose}
          />
          <Field
            label="When did this happen?"
            type="date"
            value={date}
            onChange={when}
          />
          <Field
            label="What happened?"
            rows={4}
            value={facts}
            onChange={write}
          />
          <button
            onClick={() => {
              if (sensitive.test(topic + " " + facts))
                return toast("Remove personal details.");
              edit(
                [
                  "To the " + office + ",",
                  "Subject · " + (topic || "[FILL IN]"),
                  "On " +
                    (date || "[FILL IN]") +
                    ", the following issue occurred.",
                  facts || "[FILL IN]",
                  "Please review this matter and let me know the next steps.",
                  "Thank you.",
                ].join("\n\n"),
              );
            }}
          >
            Draft grievance
          </button>
        </Group>
      ) : (
        <Group title="Review your draft">
          <Field
            label="Edit the letter"
            rows={12}
            value={body}
            onChange={(v) => {
              edit(v);
              confirm(false);
            }}
          />
          <Toggle value={ok} onChange={confirm}>
            I reviewed the text and want to save this draft.
          </Toggle>
          <button disabled={!ok} onClick={save}>
            Confirm draft
          </button>
        </Group>
      )}
      {items.map((x, i) => (
        <Group key={i} className="letter" title={x.office + " · " + x.status}>
          <p style={{ whiteSpace: "pre-wrap" }}>{x.body}</p>
          <div className="row">
            <button
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(
                  new Blob([x.body], { type: "text/plain" }),
                );
                a.download = "grievance.txt";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              }}
            >
              Export text
            </button>
            <button
              className="light"
              onClick={(e) => {
                const el = e.currentTarget.closest(".letter");
                el.classList.add("printing");
                window.print();
                el.classList.remove("printing");
              }}
            >
              Print / PDF
            </button>
            {ladder.indexOf(x.office) < 3 && (
              <button
                className="light"
                onClick={() => {
                  const next = ladder[ladder.indexOf(x.office) + 1];
                  choose(next);
                  edit(x.body.replace(x.office, next));
                  confirm(false);
                  scrollTo(0, 0);
                }}
              >
                Draft escalation
              </button>
            )}
          </div>
        </Group>
      ))}
      <small>{ladder.join(" · ")}</small>
    </Page>
  );
}
export default function Civic() {
  const { d, patch, r, t, toast } = useApp(),
    p = useLocation().pathname.split("/")[2],
    nav = useNavigate(),
    [query, set] = useState(""),
    [cat, filter] = useState("All"),
    [res, live] = useState("Unsure"),
    [doc, have] = useState("Unsure"),
    [result, show] = useState(""),
    [ref, add] = useState(""),
    [date, setDate] = useState(dateStr()),
    [id, choose] = useState(d.savedService || 1),
    [checks, check] = useState(d.checks?.[p] || []);
  const s = services.find((x) => x.id === +p),
    options = ["Unsure", "Yes", "No"],
    list = d.tracked || [],
    back = <A to="/services">Service catalogue</A>;
  if (p === "grievance") return <Complaint />;
  if (p === "tracker")
    return (
      <Page title="Application tracker" actions={back}>
        <Group title="Track an application">
          <Field
            label="Service"
            options={services.map((x) => [x.id, x.name])}
            value={id}
            onChange={choose}
          />
          <Field
            label="Private label or last four reference characters only"
            value={ref}
            maxLength={20}
            onChange={add}
          />
          <Field
            label="Applied on"
            type="date"
            max={dateStr()}
            value={date}
            onChange={setDate}
          />
          <button
            onClick={() => {
              if (
                !ref.trim() ||
                !date ||
                date > dateStr() ||
                sensitive.test(ref)
              )
                return toast("Use a short label and valid date.");
              patch({
                tracked: [{ id: +id, ref, date, status: "Pending" }, ...list],
              });
              add("");
            }}
          >
            Add to tracker
          </button>
        </Group>
        {list.map((v, i) => {
          const srv = services[v.id - 1],
            due = new Date(new Date(v.date).getTime() + srv.days * 86400000)
              .toISOString()
              .slice(0, 10);
          return (
            <Group title={srv.name + " · " + v.ref} key={i}>
              <p>Sample follow-up date · {due}</p>
              <Field
                label="Status"
                value={v.status}
                options={["Pending", "Under review", "Completed", "Returned"]}
                onChange={(status) =>
                  patch({
                    tracked: list.map((x, j) =>
                      i === j ? { ...x, status } : x,
                    ),
                  })
                }
              />
              {due < dateStr() && v.status !== "Completed" && (
                <A to="/services/grievance">Overdue · draft a follow-up</A>
              )}
            </Group>
          );
        })}
      </Page>
    );
  if (s)
    return (
      <Page
        title={s.name}
        sub="Practice guide only. Documents, eligibility, fees and timelines vary by state. Confirm with your local office."
        actions={back}
      >
        <Group title="Check your situation">
          <Field
            label="Do you live in this service area?"
            value={res}
            onChange={(v) => {
              live(v);
              show("");
            }}
            options={options}
          />
          <Field
            label={s.question}
            value={doc}
            onChange={(v) => {
              have(v);
              show("");
            }}
            options={options}
          />
          <button onClick={() => show(eligible(res, doc))}>
            Check eligibility
          </button>
        </Group>
        {(result || d.checks?.[p]) && (
          <Group title={result || "Saved checklist"}>
            <p>
              {s.office} · Sample processing time {s.days} days
            </p>
            <p>Fee · {s.fee}</p>
            <h3>Documents to carry</h3>
            {s.docs.map((k) => (
              <Toggle
                key={k}
                value={checks.includes(k)}
                onChange={(v) =>
                  check(v ? [...checks, k] : checks.filter((a) => a !== k))
                }
              >
                {k}
              </Toggle>
            ))}
            <ol>
              {s.steps.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ol>
            <div className="row">
              <button
                onClick={() => {
                  patch({
                    checks: { ...d.checks, [p]: checks },
                    savedService: s.id,
                  });
                  toast("Checklist saved on this device.");
                }}
              >
                Save checklist
              </button>
              <A
                to="/services/tracker"
                kind="light"
                onClick={() => patch({ savedService: s.id })}
              >
                Track application
              </A>
              <a
                href="https://services.india.gov.in/"
                target="_blank"
                rel="noreferrer"
              >
                Government services
              </a>
            </div>
            <Feedback type="civic" />
          </Group>
        )}
      </Page>
    );
  const visible = services.filter(
    (s) =>
      (cat === "All" || s.category === cat) &&
      s.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <main className="civic">
      <div className="page">
        <div className="feature">
          <div className="stack">
            <small className="eyebrow">Seva Kendra · {r.name}</small>
            <h1>
              Public services,
              <br />
              made simple
            </h1>
            <p>
              Prepare for your next office visit with a document checklist, or
              follow up on an application.
            </p>
            <div className="row">
              <button
                className="light"
                onClick={() => document.querySelector("#service").focus()}
              >
                Find service
              </button>
              <A to="/services/grievance">Draft grievance</A>
            </div>
          </div>
          <div className="stat glass">
            <h3>My tracked applications</h3>
            <h2>
              {list.length} total ·{" "}
              {list.filter((x) => x.status === "Pending").length} pending
            </h2>
            <Bars />
            <small>Illustrative processing windows</small>
            <A to="/services/tracker">Open tracker</A>
          </div>
        </div>
        <Group title="Service catalogue">
          <div className="dual wide">
            <Field
              id="service"
              label={t[22]}
              value={query}
              onChange={set}
              placeholder="Try residence or ration"
            />
            <Field
              label="Category"
              value={cat}
              onChange={filter}
              options={["All", ...new Set(services.map((s) => s.category))]}
            />
          </div>
          <div className="cards wide">
            {visible.map((s) => (
              <Link className="listitem" key={s.id} to={"/services/" + s.id}>
                <strong>{s.name}</strong>
                <small>
                  {s.office}
                  {d.checks?.[s.id] ? " · Saved" : ""}
                </small>
              </Link>
            ))}
          </div>
          {!visible.length && (
            <p>No matches. Try a different category or name.</p>
          )}
        </Group>
        <Group title="Local notices">
          <p>
            {r.terrain === "island"
              ? "Check boat-day ration collection dates."
              : r.terrain === "desert"
                ? "Ask the block office about water tanker schedules."
                : "Ask the village council about forest rights meetings."}
          </p>
          <p>
            Check utility amounts and due dates on your official bill. Saathi
            does not accept payments.
          </p>
        </Group>
      </div>
    </main>
  );
}
