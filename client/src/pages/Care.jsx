import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  A,
  Field,
  Group,
  Call,
  Hear,
  Speak,
  Page,
  useApp,
  Schemes,
  Modal,
  Feedback,
} from "../ui";
import { ShieldCheck, Phone, Hospital, Lock } from "lucide-react";
import { lock, unlock } from "../lib/crypto";
import { facilities, specialty, aid, dateStr } from "../../../shared/data";
import { sensitive, response, triage } from "../../../shared/rules";
import { Answer } from "./Chat";
function Wallet() {
  const { d, patch, toast } = useApp(),
    [pin, set] = useState(""),
    [items, open] = useState(null),
    [date, remind] = useState(""),
    [kind, select] = useState("Vaccination"),
    [note, add] = useState("");
  function close() {
    open(null);
    set("");
    add("");
  }
  useEffect(() => {
    if (!items) return;
    const t = setTimeout(close, 120000);
    const hide = () => {
      if (document.hidden) close();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [items]);
  async function save(x) {
    const wallet = await lock(pin, x);
    patch({ wallet });
    open(x);
  }
  return (
    <Page
      title="Health wallet"
      sub="Encrypted on this device. The PIN cannot be recovered. Locks when you leave or after two minutes."
      actions={<A to="/health">Health home</A>}
    >
      {!items ? (
        <Group title={d.wallet ? "Unlock records" : "Create a private wallet"}>
          <Field
            label="6–12 digit PIN"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            value={pin}
            onChange={set}
          />
          <button
            onClick={async () => {
              if (!/^\d{6,12}$/.test(pin))
                return toast("Choose 6 to 12 digits.");
              try {
                if (d.wallet) open(await unlock(pin, d.wallet));
                else await save([]);
              } catch {
                toast("Unable to unlock. Check your PIN.");
              }
            }}
          >
            <Lock size={17} />
            {d.wallet ? "Unlock" : "Create wallet"}
          </button>
        </Group>
      ) : (
        <>
          <Group title="Add a record">
            <Field
              label="Type"
              value={kind}
              onChange={select}
              options={["Vaccination", "Report", "Prescription", "Visit"]}
            />
            <Field
              label="Record label · no personal numbers"
              value={note}
              onChange={add}
              maxLength={70}
            />
            <Field
              label="Reminder"
              value={date}
              onChange={remind}
              type="date"
            />
            <div className="row">
              <button
                onClick={async () => {
                  if (!note.trim() || sensitive.test(note))
                    return toast("Enter a short, private label.");
                  await save([...items, { kind, note, date }]);
                  add("");
                }}
              >
                Encrypt and save
              </button>
              <button className="light" onClick={close}>
                Lock now
              </button>
            </div>
          </Group>
          {items.map((x, i) => (
            <Group key={i} title={x.kind}>
              <p>
                {x.note} · {x.date}
              </p>
              <button
                className="light"
                onClick={() => save(items.filter((_, j) => j !== i))}
              >
                Remove
              </button>
            </Group>
          ))}
        </>
      )}
    </Page>
  );
}
function Triage() {
  const { r, d } = useApp(),
    [text, set] = useState(""),
    [level, pick] = useState("unsure"),
    [done, check] = useState(false);
  const result = triage(text, level),
    em = result === "Emergency now";
  return (
    <Page
      title="Symptom guide"
      sub="Use this to decide where to seek help. It cannot diagnose an illness. In danger, call 112 now."
      actions={
        <>
          <Call />
          <A to="/health">Health home</A>
        </>
      }
    >
      <div className="dual">
        <Group title="What is happening?">
          <Field
            label="Symptoms only · omit personal details"
            value={text}
            onChange={(v) => {
              set(v);
              check(false);
            }}
            rows={3}
            placeholder="Describe the main symptom"
          />
          <Speak
            onText={(v) => {
              set(v);
              check(false);
            }}
          />
          <Field
            label="Which best describes the situation?"
            options={[
              ["unsure", "Unsure or worsening"],
              ["emergency", "Serious danger or trouble breathing"],
              ["stable", "Stable, but symptoms continue"],
              ["mild", "Mild and improving, no danger signs"],
            ]}
            value={level}
            onChange={(v) => {
              pick(v);
              check(false);
            }}
          />
          <button onClick={() => check(true)}>Check urgency</button>
        </Group>
        {em ? (
          <Group>
            <Answer
              card={response({
                message:
                  triage(text) === "Emergency now" ? text : "severe injury",
                code: r.code,
              })}
            />
            <p>
              Ask the dispatcher about{" "}
              {d.terrain === "island"
                ? "boat access"
                : d.terrain === "desert"
                  ? "a long-distance ambulance"
                  : "access from the nearest road"}
              .
            </p>
          </Group>
        ) : done ? (
          <Group title={result}>
            <p>
              {level === "mild"
                ? "Speak to a local health worker for self-care instructions. Seek care if symptoms persist or worsen."
                : "Contact a health professional for assessment. Seek urgent help if symptoms worsen."}
            </p>
            <A to="/health/facilities">View facility directory</A>
            <Call />
            <Feedback type="health" />
          </Group>
        ) : (
          <Group title="Danger signs">
            <p>
              Chest pain, difficulty breathing, heavy bleeding, a snake bite or
              loss of consciousness need immediate help.
            </p>
            <A to="/health/emergency">Emergency information</A>
          </Group>
        )}
      </div>
    </Page>
  );
}
export default function Care() {
  const { d, r, patch, t, record, toast } = useApp(),
    loc = useLocation(),
    path = loc.pathname.split("/")[2],
    [filter, choose] = useState(
      new URLSearchParams(loc.search).get("care") || "All",
    ),
    [facility, show] = useState(null),
    [slot, schedule] = useState(""),
    [method, contact] = useState("In person"),
    [kind, pick] = useState("Antenatal visit"),
    [date, set] = useState("");
  const local = facilities.filter((x) => x.code === r.code),
    queued = d.events.filter((x) => x.type === "appointment"),
    back = <A to="/health">Health home</A>;
  if (path === "triage") return <Triage />;
  if (path === "wallet") return <Wallet />;
  if (path === "emergency")
    return (
      <Page
        title="Emergency help"
        sub="Call 112 in India for urgent assistance. Ask the dispatcher for the nearest suitable hospital. Never rely on the sample directory in an emergency."
        actions={
          <>
            <Call />
            {back}
          </>
        }
      >
        <div className="cards">
          {aid.map(([topic, text, url]) => (
            <Group title={topic} key={topic}>
              <p>{text}</p>
              <div className="row">
                <Hear text={text} />
                <a href={url} target="_blank" rel="noreferrer">
                  First aid source
                </a>
              </div>
            </Group>
          ))}
        </div>
      </Page>
    );
  if (path === "mother-child")
    return (
      <Page
        title="Mother & child"
        sub="Record visit dates agreed with your health worker. Reminders are visible on this page."
        actions={back}
      >
        <Group title="Visit calendar">
          <Field
            label="Visit type"
            value={kind}
            onChange={pick}
            options={[
              "Antenatal visit",
              "Immunisation",
              "Growth check",
              "ASHA visit",
            ]}
          />
          <Field label="Visit date" type="date" value={date} onChange={set} />
          <button
            onClick={() => {
              if (date)
                patch({ visits: [...(d.visits || []), { date, kind }] });
              else toast("Choose a date.");
            }}
          >
            Set reminder
          </button>
          {d.visits?.map((v, i) => (
            <div className="row" key={i}>
              {v.date} · {v.kind}
              <button
                className="light"
                onClick={() =>
                  patch({ visits: d.visits.filter((_, j) => j !== i) })
                }
              >
                Done
              </button>
            </div>
          ))}
        </Group>
        <Group title="Urgent warning signs">
          <p>
            Bleeding during pregnancy, chest pain or trouble breathing need
            urgent medical help.
          </p>
          <Call />
          <a href="https://www.cdc.gov/hearher/maternal-warning-signs/index.html">
            Maternal warning signs
          </a>
        </Group>
      </Page>
    );
  if (path === "facilities")
    return (
      <Page
        title={t[21]}
        tag={r.name + " · Sample directory"}
        sub="Example facilities and hours for practice. Saving a request does not book a doctor."
        actions={
          <>
            {back}
            <Call />
          </>
        }
      >
        <Field
          label="Specialty"
          options={["All", ...specialty]}
          value={filter}
          onChange={choose}
        />
        <div className="cards">
          {local
            .filter((f) => filter === "All" || f.services.includes(filter))
            .map((f) => (
              <Group key={f.id} title={f.name}>
                <small>
                  {f.hours} · {f.travel} min by {f.via}
                </small>
                <p>{f.services.join(" · ")}</p>
                <p>{f.access}</p>
                <div className="row">
                  <button onClick={() => show(f)}>Request visit</button>
                  <A to="/mobility" kind="light">
                    Route
                  </A>
                </div>
              </Group>
            ))}
        </div>
        {facility && (
          <Modal title={facility.name} close={() => show(null)}>
            <Field
              label="Specialty"
              value={filter === "All" ? facility.services[0] : filter}
              onChange={choose}
              options={facility.services}
            />
            <Field
              label="Preferred date and time"
              value={slot}
              type="datetime-local"
              onChange={schedule}
            />
            <Field
              label="Contact method"
              value={method}
              onChange={contact}
              options={["In person", "ASHA worker", "Teleconsultation"]}
            />
            <p>
              Saved as a request for your own follow-up. No clinic receives it.
            </p>
            <button
              onClick={() => {
                if (!slot || new Date(slot).getTime() < Date.now())
                  return toast("Choose a future time.");
                record("appointment", {
                  facility: facility.id,
                  slot,
                  method,
                  specialty: filter === "All" ? facility.services[0] : filter,
                });
                show(null);
              }}
            >
              Save request
            </button>
          </Modal>
        )}
        <Group title={"Your requests · " + queued.length}>
          {queued.map((e) => (
            <p key={e.key}>
              {e.data.specialty} · {e.data.slot.replace("T", " ")} ·{" "}
              {e.data.method} · Unconfirmed
            </p>
          ))}
          <a
            className="btn"
            href="https://esanjeevani.mohfw.gov.in/"
            target="_blank"
            rel="noreferrer"
          >
            Official teleconsultation portal
          </a>
        </Group>
      </Page>
    );
  return (
    <main className="clinic">
      <a className="hotline" href="tel:112">
        <Phone size={18} />
        Emergency assistance in India · Call 112
      </a>
      <div className="page">
        <div className="between">
          <h2>Swasthya Setu</h2>
          <div className="row">
            {[
              "facilities",
              "triage",
              "wallet",
              "mother-child",
              "emergency",
            ].map((s, i) => (
              <A kind="ghost" key={s} to={"/health/" + s}>
                {
                  [
                    "Facilities",
                    "Triage",
                    "Wallet",
                    "Mother & child",
                    "First aid",
                  ][i]
                }
              </A>
            ))}
          </div>
        </div>
        <div className="caretitle">
          <h1>
            Where can you
            <br />
            find care nearby?
          </h1>
          <div className="ecg">
            <svg viewBox="0 0 1100 130" preserveAspectRatio="none">
              <path
                fill="none"
                stroke="#fa6652"
                strokeWidth="7"
                strokeDasharray="5 3"
                d="M0 70H110V50H130V70H162V108H184V10H208V89H234V70H800V50H830V75H875V113H889V8H915V99H945V70H1100"
              />
            </svg>
            <A to="/health/triage">Start symptom check</A>
          </div>
        </div>
        <div className="cards cliniccards">
          <Group title="Community care">
            <Hospital size={56} />
            <p>
              Browse {local.length} sample facilities around {r.name}.
            </p>
            <A to="/health/facilities">Find facilities</A>
          </Group>
          <Group title="Visit requests">
            <b>{queued.length}</b>
            <p>Saved for follow-up · no appointments confirmed</p>
            <A to="/health/facilities">Review requests</A>
          </Group>
          <Group title="Health wallet">
            <ShieldCheck size={55} />
            <p>Keep records encrypted on your own device.</p>
            <A to="/health/wallet">Open wallet</A>
          </Group>
        </div>
        <Group title="Specialties">
          <div className="row">
            {specialty.map((s) => (
              <A
                kind="light"
                to={"/health/facilities?care=" + encodeURIComponent(s)}
                key={s}
              >
                {s}
              </A>
            ))}
          </div>
        </Group>
        <Schemes domain="health" />
      </div>
    </main>
  );
}
