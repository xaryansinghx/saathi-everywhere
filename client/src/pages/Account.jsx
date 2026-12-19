import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  A,
  Group,
  Field,
  Toggle,
  Page,
  Locale,
  Hear,
  useApp,
  Modal,
} from "../ui";
import { sky, regions, terrains } from "../../../shared/data";
import { read, write, remove, post, cachePacks, age } from "../lib/store";
import { sensitive } from "../../../shared/rules";
function Preferences() {
  const { d, t, choose, r } = useApp();
  return (
    <>
      <Locale />
      <Field
        label="Terrain"
        options={sky.map((s, i) => [s, t[4 + i]])}
        value={d.terrain}
        onChange={(v) => choose(v)}
      />
      <Field
        label="Region"
        options={regions
          .filter((x) => x.terrain === d.terrain)
          .map((x) => [x.code, x.name])}
        value={r.code}
        onChange={(v) => choose(r.terrain, v)}
      />
    </>
  );
}
function Setup({ cloud }) {
  const { d, t, patch, toast, idx } = useApp(),
    nav = useNavigate(),
    [members, edit] = useState(
      d.members.length
        ? d.members
        : [{ role: "Learner", age: "6–12", grade: d.grade, nick: "" }],
    ),
    [ok, agree] = useState(false),
    [share, allow] = useState(!!d.share),
    [sync, request] = useState(d.sync),
    [net, set] = useState(d.net || "Patchy");
  function change(i, k, v) {
    edit(members.map((x, j) => (i === j ? { ...x, [k]: v } : x)));
  }
  const text =
    "Saathi saves your preferences and activities on this device. Anyone with access to it may see them. Use nicknames." +
    (cloud
      ? " Optional sync saves selected activities to your private app account. It never contacts a public service."
      : " Cloud sync is unavailable. New activity stays on this device.");
  return (
    <Page
      title={t[18]}
      sub="Choose your language and region. Add up to six members."
    >
      <Group title="Your community">
        <div className="dual wide">
          <Preferences />
          <Field
            label="Connectivity"
            value={net}
            onChange={set}
            options={["Patchy", "Usually online", "Mostly offline"]}
          />
        </div>
      </Group>
      {members.map((m, i) => (
        <Group key={i} title={"Member " + (i + 1)}>
          <div className="dual wide">
            <Field
              label="Nickname (optional)"
              maxLength={30}
              value={m.nick || ""}
              onChange={(v) => change(i, "nick", v)}
            />
            <Field
              label="Age group"
              options={["0–5", "6–12", "13–17", "18–59", "60+"]}
              value={m.age}
              onChange={(v) => change(i, "age", v)}
            />
            <Field
              label="Role"
              value={m.role}
              options={["Learner", "Guardian", "Farmer", "Member", "Teacher"]}
              onChange={(v) => change(i, "role", v)}
            />
            {m.role === "Learner" && (
              <Field
                label={t[19]}
                options={Array.from({ length: 12 }, (_, i) => i + 1)}
                value={m.grade || 1}
                onChange={(v) => change(i, "grade", +v)}
              />
            )}
            <Field
              label="Accessibility"
              value={m.need || "Default"}
              options={[
                "Default",
                "Large text",
                "High contrast",
                "Voice guidance",
                "Travel assistance",
              ]}
              onChange={(v) => change(i, "need", v)}
            />
          </div>
          {members.length > 1 && (
            <button
              className="light"
              onClick={() => edit(members.filter((_, j) => i !== j))}
            >
              Remove member
            </button>
          )}
        </Group>
      ))}
      {members.length < 6 && (
        <button
          className="light"
          onClick={() =>
            edit([...members, { role: "Member", nick: "", age: "18–59" }])
          }
        >
          Add member
        </button>
      )}
      <Group title="Consent">
        <p>{text}</p>
        <Hear text={text} />
        <Toggle value={ok} onChange={agree}>
          I agree to save this household on the device.
        </Toggle>
        {idx === 0 && (cloud || d.sync) && (
          <Toggle value={sync} onChange={request}>
            Sync new activity records, including visit requests, to the private
            app.
          </Toggle>
        )}
        <Toggle value={share} onChange={allow}>
          Allow a Mitra to help during an approved device session.
        </Toggle>
        <button
          disabled={!ok}
          onClick={() => {
            if (members.some((m) => sensitive.test(m.nick)))
              return toast("Use nicknames only.");
            patch({
              members: members.map((m) => ({
                ...m,
                grade: m.role === "Learner" ? m.grade || 1 : null,
              })),
              grade: members.find((m) => m.role === "Learner")?.grade || 1,
              net,
              share,
              sync,
              consent: true,
            });
            nav("/");
            toast("Household saved");
          }}
        >
          Save household
        </button>
      </Group>
    </Page>
  );
}
function Mitra() {
  const { d, idx, switchHouse, toast } = useApp(),
    [others, set] = useState([]),
    [ok, check] = useState(false),
    [target, pick] = useState(0);
  useEffect(() => {
    Promise.all(
      [0, 1, 2, 3, 4, 5].map(async (id) => ({
        id,
        v: await read("home" + id),
      })),
    ).then(set);
  }, []);
  return (
    <Page
      title="Saathi Mitra"
      sub="A local shared-device session for a volunteer and household together. Only use with the household present. This is not a staff sign-in."
      actions={<A to="/start">Review household consent</A>}
    >
      <Group title={"Active household " + (idx + 1)}>
        <Field
          label="Switch household"
          value={target}
          onChange={(v) => {
            pick(+v);
            check(false);
          }}
          options={others.map(({ id, v }) => [
            id,
            "Household " + (id + 1) + (v?.consent ? "" : " · new"),
          ])}
        />
        <Toggle value={ok} onChange={check}>
          The selected household is present and gives permission for this
          session.
        </Toggle>
        <button
          disabled={!ok}
          onClick={async () => {
            const choice = others[target]?.v;
            if (choice?.consent && !choice.share)
              return toast("This household has not enabled Mitra access.");
            await switchHouse(target);
          }}
        >
          Switch with consent
        </button>
        {idx !== 0 && (
          <button className="light" onClick={() => switchHouse(0)}>
            End session and return home
          </button>
        )}
        <p>
          A new household can choose its sharing preferences from My household.
        </p>
      </Group>
    </Page>
  );
}
export default function Account() {
  const page = useLocation().pathname,
    { d, r, patch, t, toast, bytes, idx, pending, sync, install, setInstall } =
      useApp(),
    [erase, confirm] = useState(false),
    [ai, setAi] = useState(false),
    [cloud, setCloud] = useState(false);
  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((x) => {
        setAi(!!x.ai);
        setCloud(x.ok === true && x.sync === true);
      })
      .catch(() => {});
  }, []);
  if (page === "/start") return <Setup cloud={cloud} />;
  if (page === "/mitra") return <Mitra />;
  if (page === "/safety")
    return (
      <Page title="Safety & privacy">
        <Group title="Practice data">
          <p>
            Travel times, facilities, prices, schools, eligibility checks and
            alerts are examples for learning. Check official sources for real
            decisions. Saathi cannot send emergency help, make bookings or
            submit government forms.
          </p>
          <a href="https://112.gov.in/">Emergency Response Support System</a>
          <a href="https://sachet.ndma.gov.in/">Official local warnings</a>
          <a href="https://www.myscheme.gov.in/">Official scheme finder</a>
        </Group>
        <Group title="What stays on this device">
          <p>
            Chat history, diary notes, plot coordinates and wallet records stay
            here. The health wallet is encrypted. Use only nicknames. Avoid
            phone numbers, government identifiers, bank details, private
            addresses and personal images.
          </p>
          <p>
            Optional sync stores selected activity records. Online AI sends the
            current question or a chosen crop photo for processing if enabled.
            Your browser may process speech through its own online service.
          </p>
          <p>
            Content and speech support vary by language. Learn and service
            guides are mainly in English. Confirm translations with someone you
            trust.
          </p>
          <A to="/settings">Privacy controls</A>
        </Group>
      </Page>
    );
  if (page === "/impact") {
    const count = (k) => d.events.filter((e) => e.type === k).length,
      week = d.events.filter((e) => Date.now() - e.at < 604800000);
    return (
      <Page
        title="My impact"
        sub="Recorded on this device for this household. Requests and practice actions are separate from confirmed outcomes."
      >
        <div className="cards">
          {[
            [
              "Learning minutes this week",
              week
                .filter((e) => e.type === "learning")
                .reduce((n, e) => n + e.data.minutes, 0),
            ],
            [
              "Practice sets this week",
              week.filter((e) => e.data.score != null).length,
            ],
            [
              "Concepts mastered",
              Object.values(d.scores || {}).filter((s) => s.level === 3).length,
            ],
            ["Plots saved", d.plots?.length || 0],
            ["Visit requests", count("appointment")],
            ["Check-ins", count("checkin")],
            ["Alerts acknowledged", d.ack?.length || 0],
            ["Applications tracked", d.tracked?.length || 0],
            [
              "Helpful responses",
              d.events.filter((e) => e.data.answer === "Yes").length,
            ],
            ["Offline activities", d.events.filter((e) => e.offline).length],
          ].map(([label, v]) => (
            <Group key={label}>
              <small>{label}</small>
              <h1>{v}</h1>
            </Group>
          ))}
        </div>
        <Group title="Recent activity">
          {d.events.length ? (
            d.events.slice(0, 15).map((e) => (
              <p key={e.key}>
                {e.type} · {age(e.at)} · {e.pending ? "Queued" : "Recorded"}
              </p>
            ))
          ) : (
            <p>Complete a lesson or save a check-in to see your activity.</p>
          )}
        </Group>
      </Page>
    );
  }
  return (
    <Page
      title={t[15]}
      actions={
        <>
          <A to="/start">{t[18]}</A>
          <A to="/mitra">Mitra mode</A>
          <A to="/safety">Privacy</A>
        </>
      }
    >
      <div className="dual">
        <Group title="Language & location">
          <Preferences />
          <small>
            Some content is in English. The local guide falls back to Hindi for
            unsupported languages.
          </small>
        </Group>
        <Group title="Accessibility">
          {Object.entries({
            large: "Large text",
            contrast: "High contrast",
            voice: "Read each screen aloud",
            iconFirst: "Larger icons",
            reduced: "Reduce motion",
            dyslexia: "Spaced lettering",
          }).map(([k, name]) => (
            <Toggle
              key={k}
              value={d.access[k]}
              onChange={(v) => patch({ access: { ...d.access, [k]: v } })}
            >
              {name}
            </Toggle>
          ))}
        </Group>
        <Group title="Offline packs">
          <p>
            {Math.ceil(bytes / 1024)} KB · Core, 3 terrains and 12 grades on
            this device. The app shell and pictures cache separately.
          </p>
          <button
            onClick={async () => {
              await cachePacks();
              toast("Saved content checked.");
            }}
          >
            Refresh saved packs
          </button>
          {install ? (
            <button
              onClick={() => {
                install.prompt();
                setInstall(null);
              }}
            >
              Install Saathi
            </button>
          ) : (
            <p>
              For offline use, open the published site online first. Use Install
              or Add to Home Screen in your browser when available.
            </p>
          )}
        </Group>
        <Group title="Data controls">
          <p>
            {!cloud
              ? "Cloud sync is unavailable. New activity stays on this device."
              : d.sync
                ? "Sync enabled · " + pending.length + " queued activities"
                : "Device only · activity sync off"}
          </p>
          {cloud && d.sync && (
            <button
              onClick={() => {
                sync();
                toast("Checking pending items…");
              }}
            >
              Sync now
            </button>
          )}
          <A to="/start" kind="light">
            Manage consent
          </A>
          {ai ? (
            <Toggle value={d.ai} onChange={(v) => patch({ ai: v })}>
              Send current questions and selected crop photos to Gemini for
              online guidance
            </Toggle>
          ) : (
            <p>Using the on-device guide. Online AI is not configured.</p>
          )}
          <button className="danger" onClick={() => confirm(true)}>
            Erase household
          </button>
        </Group>
      </div>
      {erase && (
        <Modal title="Erase this household?" close={() => confirm(false)}>
          <p>
            This removes this profile, wallet and activities permanently,
            including any synced copy.
          </p>
          <button
            className="danger"
            onClick={async () => {
              try {
                if (d.csrf) await post("household", {}, d.csrf, "DELETE");
                await remove("home" + idx);
                location.assign("/");
              } catch {
                confirm(false);
                toast(
                  "Server deletion failed. Local data retained. Check the connection.",
                );
              }
            }}
          >
            Permanently erase
          </button>
        </Modal>
      )}
    </Page>
  );
}
