import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  A,
  Page,
  Field,
  Toggle,
  Group,
  useApp,
  Hear,
  Feedback,
  Schemes,
} from "../ui";
import { lessons, schools, dateStr, regions } from "../../../shared/data";
import { mastery, sensitive } from "../../../shared/rules";
import { displayDate, write } from "../lib/store";
import { BookOpen, Sun, Clock, Triangle, Box, Atom, Play } from "lucide-react";
const grades = Array.from({ length: 12 }, (_, i) => i + 1);
const colors = [
  "#de713e",
  "#155749",
  "#314bac",
  "#b63348",
  "#dc9f32",
  "#243c67",
];
function ClassRoom() {
  const { d, patch, record, toast } = useApp(),
    [name, set] = useState(""),
    [g, grade] = useState(d.grade),
    [id, select] = useState(0),
    [roster, setRoster] = useState(""),
    [slot, setSlot] = useState(""),
    [msg, post] = useState(""),
    [lesson, setLesson] = useState(1),
    [attendance, mark] = useState({});
  const list = d.classes || [],
    c = list[id];
  function update(data) {
    patch({ classes: list.map((v, i) => (i === id ? { ...v, ...data } : v)) });
  }
  return (
    <Page
      title="Teacher workspace"
      sub="Private classroom on this device. Use anonymous learner labels only."
      actions={<A to="/schools">Schools</A>}
    >
      <Group title="Create a class">
        <div className="dual wide">
          <Field label="Class name" value={name} onChange={set} />
          <Field label="Grade" value={g} options={grades} onChange={grade} />
        </div>
        <Field
          label="Learner labels separated by commas"
          value={roster}
          onChange={setRoster}
          placeholder="Learner A, Learner B"
        />
        <button
          onClick={() => {
            if (!name.trim() || sensitive.test(name + roster))
              return toast("Use a class name and anonymous learner labels.");
            const students = roster
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
            patch({
              classes: [
                {
                  name,
                  grade: g,
                  students: students.length
                    ? students.slice(0, 80)
                    : ["Learner 1"],
                  code: crypto.randomUUID().slice(0, 6).toUpperCase(),
                  assign: [],
                  days: [],
                  notices: [],
                },
                ...list,
              ],
            });
            select(0);
            set("");
            setRoster("");
          }}
        >
          Create class
        </button>
      </Group>
      {c && (
        <>
          <Field
            label="Active class"
            options={list.map((s, i) => [i, s.name + " · " + s.code])}
            value={id}
            onChange={(v) => {
              select(+v);
              mark({});
            }}
          />
          <div className="dual">
            <Group title={"Attendance · " + dateStr()}>
              {c.students.map((s, i) => (
                <Field
                  key={i}
                  label={s}
                  options={["Present", "Absent", "Late", "Excused"]}
                  value={attendance[i] || "Present"}
                  onChange={(v) => mark({ ...attendance, [i]: v })}
                />
              ))}
              <button
                onClick={() => {
                  const values = c.students.map(
                    (_, i) => attendance[i] || "Present",
                  );
                  update({
                    days: [
                      ...c.days.filter((a) => a.date !== dateStr()),
                      { date: dateStr(), values },
                    ],
                  });
                  record("attendance", {
                    code: c.code,
                    count: values.filter((v) => v === "Present").length,
                    total: values.length,
                  });
                  toast("Attendance saved");
                }}
              >
                Save attendance
              </button>
              {c.days.map((a) => (
                <div className="row" key={a.date}>
                  {a.date}
                  {a.values.map((v, i) => (
                    <span
                      key={i}
                      className="tag"
                      style={{ background: v === "Absent" ? "#ffd5d1" : "" }}
                      title={c.students[i]}
                    >
                      {v}
                    </span>
                  ))}
                </div>
              ))}
            </Group>
            <Group title="Multi-grade assignments">
              <Field
                label="Choose lesson"
                options={lessons.map((l) => [l.id, l.grade + " · " + l.title])}
                value={lesson}
                onChange={setLesson}
              />
              <button
                onClick={() =>
                  update({ assign: [...new Set([...c.assign, +lesson])] })
                }
              >
                Assign lesson
              </button>
              {c.assign.map((n) => (
                <Link key={n} to={"/learn/lesson/" + n}>
                  {lessons[n - 1].title} · device mastery{" "}
                  {d.scores?.[n]?.level || 0}/3
                </Link>
              ))}
              <Field label="Notice or live class" value={msg} onChange={post} />
              <Field
                label="Class slot"
                type="datetime-local"
                value={slot}
                onChange={setSlot}
              />
              <button
                onClick={() => {
                  if (!msg || sensitive.test(msg)) return;
                  update({ notices: [...c.notices, { msg, slot }] });
                  post("");
                }}
              >
                Post locally
              </button>
              {c.notices.map((a, i) => (
                <p key={i}>
                  {a.msg} · {a.slot.replace("T", " ")}
                </p>
              ))}
            </Group>
          </div>
        </>
      )}
    </Page>
  );
}
function Practice({ l }) {
  const { patch, d, record } = useApp(),
    [n, next] = useState(0),
    [answer, set] = useState(""),
    [done, check] = useState(false),
    [h, hint] = useState(0),
    [score, add] = useState(0),
    started = useRef(Date.now()),
    q = l.questions[n];
  const current = d.scores?.[l.id] || {},
    correct = answer.trim() === q?.answer;
  return (
    <Page
      title={l.title}
      tag={"Grade " + l.grade + " · Practice"}
      actions={<A to="/learn">All lessons</A>}
    >
      <Group
        className="reading"
        title={
          q
            ? "Question " + (n + 1) + " of 5"
            : "You scored " + score + " out of 5"
        }
      >
        {q ? (
          <>
            <h2>{q.stem}</h2>
            <Hear text={q.stem} />
            {q.qtype === "mcq" ? (
              <div className="row">
                {q.options.map((o) => (
                  <button
                    className={answer === o ? "" : "light"}
                    key={o}
                    disabled={done}
                    onClick={() => set(o)}
                  >
                    {o}
                  </button>
                ))}
              </div>
            ) : (
              <Field
                label="Type your answer"
                disabled={done}
                value={answer}
                onChange={set}
              />
            )}
            {q.hints.slice(0, h).map((s) => (
              <p key={s}>{s}</p>
            ))}
            {!done ? (
              <div className="row">
                <button
                  disabled={!answer.trim()}
                  onClick={() => {
                    check(true);
                    if (correct) add(score + 1);
                    patch({
                      scores: {
                        ...d.scores,
                        [l.id]: mastery(current, correct),
                      },
                    });
                  }}
                >
                  Check answer
                </button>
                <button
                  className="light"
                  disabled={h === 3}
                  onClick={() => hint(h + 1)}
                >
                  Hint {h}/3
                </button>
              </div>
            ) : (
              <>
                <p className="note" role="status">
                  {correct ? "Correct!" : "Let’s review."} {q.explanation}
                </p>
                <button
                  onClick={() => {
                    if (n === 4)
                      record("learning", {
                        lesson: l.id,
                        score,
                        minutes: Math.round(
                          (Date.now() - started.current) / 60000,
                        ),
                      });
                    next(n + 1);
                    check(false);
                    set("");
                    hint(0);
                  }}
                >
                  {n === 4 ? "Finish" : "Next question"}
                </button>
              </>
            )}
          </>
        ) : (
          <>
            <p>
              Mastery {current.level}/3 · Review on {displayDate(current.next)}
            </p>
            <A to="/learn/progress">See progress</A>
            <Feedback type="learn" />
          </>
        )}
      </Group>
    </Page>
  );
}
function Player({ l }) {
  const { d, openChat, record } = useApp(),
    [i, set] = useState(0),
    cards = [...l.cards, l.example, l.recap],
    start = useRef(Date.now());
  return (
    <Page
      theme="player"
      tag={"Grade " + l.grade + " · " + l.subject}
      title={l.title}
      actions={<A to="/learn">All lessons</A>}
    >
      <Group className="reading">
        <div className="between wide">
          <span className="tag">
            {
              [
                "Discover",
                "Explore",
                "Remember",
                "Worked example",
                "30-second recap",
              ][i]
            }{" "}
            · {i + 1}/5
          </span>
          <Hear text={cards[i]} />
        </div>
        <svg viewBox="0 0 420 92" width="100%" aria-label="Lesson steps">
          {cards.map((v, k) => (
            <g key={k}>
              <circle
                cx={50 + k * 80}
                cy="46"
                r={i === k ? 35 : 24}
                fill={i === k ? "#1f3fb0" : "#d9e1fc"}
              />
              <text
                x={50 + k * 80}
                y="54"
                fontSize="22"
                textAnchor="middle"
                fill={i === k ? "white" : "#1f3fb0"}
              >
                {k + 1}
              </text>
            </g>
          ))}
        </svg>
        <h2>{cards[i]}</h2>
        <p>
          Imagine this at{" "}
          {d.terrain === "island"
            ? "a village jetty"
            : d.terrain === "desert"
              ? "a desert water point"
              : "a hillside market"}
          . Can you give another example?
        </p>
        <div className="row">
          <button className="light" disabled={!i} onClick={() => set(i - 1)}>
            Back
          </button>
          {i < 4 ? (
            <button onClick={() => set(i + 1)}>Next card</button>
          ) : (
            <A
              to={"/learn/practice/" + l.id}
              onClick={() =>
                record("learning", {
                  lesson: l.id,
                  minutes: Math.round((Date.now() - start.current) / 60000),
                })
              }
            >
              Start practice
            </A>
          )}
          <button className="light" onClick={() => openChat(l.title, "tutor")}>
            Ask for a hint
          </button>
        </div>
      </Group>
    </Page>
  );
}
export default function Learn() {
  const { d, t, patch, r, toast } = useApp(),
    p = useLocation().pathname.split("/"),
    nav = useNavigate(),
    g = +p[2] || +d.grade,
    items = lessons.filter((x) => x.grade === g),
    [sel, set] = useState(0),
    [filter, filterBy] = useState("All schools"),
    start = useRef(0);
  const l = lessons[Number(p[3]) - 1] || items[0] || lessons[0],
    scores = d.scores || {};
  const change = (v) => {
    if (v < 1 || v > 12) return;
    patch({ grade: +v });
    set(0);
  };
  if (p[1] === "teacher") return <ClassRoom />;
  if (p[1] === "schools")
    return (
      <Page
        title="Schools nearby"
        tag={r.name + " · Sample directory"}
        actions={
          <>
            <A to="/learn">Pathshala</A>
            <A to="/teacher">Teacher workspace</A>
          </>
        }
      >
        <Field
          label="Filter"
          value={filter}
          onChange={filterBy}
          options={["All schools", "Grade " + g, "Hostel", "Ramp"]}
        />
        <div className="cards">
          {schools
            .filter(
              (x) =>
                x.code === r.code &&
                (filter === "All schools" ||
                  (filter.includes("Grade")
                    ? g >= x.grades[0] && g <= x.grades[1]
                    : x.features.includes(filter))),
            )
            .map((s) => (
              <Group key={s.id} title={s.name}>
                <p>
                  {s.medium} · Grades {s.grades.join("–")}
                </p>
                <p>{s.features}</p>
                <small>
                  {s.travel} min by {s.via}
                </small>
                <A to="/mobility">Transport</A>
              </Group>
            ))}
        </div>
        <Schemes domain="learn" />
      </Page>
    );
  if (p[2] === "practice") return <Practice l={l} />;
  if (p[2] === "lesson") return <Player l={l} />;
  if (p[2] === "progress") {
    const summary =
      "This week you finished " +
      d.events.filter(
        (e) =>
          e.type === "learning" &&
          e.data.score != null &&
          Date.now() - e.at < 604800000,
      ).length +
      " practice sets. Ask your child to explain one example aloud.";
    return (
      <Page title="Learning progress" actions={<A to="/learn">Pathshala</A>}>
        <Group title="For parents">
          <p>{summary}</p>
          <Hear text={summary} />
        </Group>
        <div className="cards">
          {lessons
            .filter((x) => scores[x.id] || x.grade === g)
            .map((x) => (
              <Group key={x.id} title={x.title}>
                <progress value={scores[x.id]?.level || 0} max="3" />
                <p>
                  Mastery {scores[x.id]?.level || 0}/3 ·{" "}
                  {scores[x.id] ? displayDate(scores[x.id].next) : "New lesson"}
                </p>
                <A to={"/learn/practice/" + x.id}>Practise</A>
              </Group>
            ))}
        </div>
      </Page>
    );
  }
  if (p[2])
    return (
      <Page
        title={"Grade " + g + " · " + decodeURIComponent(p[3] || "Subjects")}
        actions={<A to="/learn">Grades</A>}
      >
        {items
          .filter((l) => l.subject === decodeURIComponent(p[3]))
          .map((l) => (
            <Group title={l.title} key={l.id}>
              <p>{l.cards[0]}</p>
              <A to={"/learn/lesson/" + l.id}>Open lesson</A>
            </Group>
          ))}
      </Page>
    );
  if (!items.length)
    return (
      <Page title="Grade unavailable">
        <A to="/learn">Choose another grade</A>
      </Page>
    );
  const active = items[sel],
    Icon = [Box, Sun, Atom, Triangle, Clock, BookOpen][(g - 1) % 6];
  return (
    <main className="academy">
      <div className="page">
        <div className="between">
          <h1>Pathshala</h1>
          <div className="row">
            <A to="/schools">Schools</A>
            <A to="/teacher">Teacher</A>
            <A to="/learn/progress">Progress</A>
          </div>
        </div>
        <div
          className="archive"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") change(g + 1);
            if (e.key === "ArrowLeft") change(g - 1);
          }}
          onTouchStart={(e) => (start.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const dx = start.current - e.changedTouches[0].clientX;
            if (Math.abs(dx) > 48) change(g + Math.sign(dx));
          }}
        >
          {grades.map((n) => {
            const x = n - g;
            return (
              <button
                aria-label={"Grade " + n + " cover"}
                key={n}
                className="book"
                style={{
                  background: colors[(n - 1) % 6],
                  zIndex: 14 - Math.abs(x),
                  transform:
                    "translate(-50%,-50%) translateX(" +
                    (x === 0 ? 0 : Math.sign(x) * (90 + 50 * Math.abs(x))) +
                    "%) translateY(" +
                    x * x * 1.8 +
                    "%) rotateY(" +
                    -Math.sign(x) *
                      (x ? 67 + Math.min(10, Math.abs(x) * 2) : 0) +
                    "deg) scale(" +
                    (1 - Math.abs(x) * 0.038) +
                    ")",
                }}
                onClick={() =>
                  x ? change(n) : nav("/learn/lesson/" + active.id)
                }
              >
                {x ? (
                  "Grade " + n
                ) : (
                  <>
                    <small>SAATHI · GRADE {g}</small>
                    <Icon size={72} strokeWidth={1.25} />
                    <strong>{active.title}</strong>
                    <Play fill="white" size={18} />
                  </>
                )}
              </button>
            );
          })}
        </div>
        <div className="stack" style={{ textAlign: "center" }}>
          <small>
            {t[19]} · Grade {g}
          </small>
          <div className="ruler">
            {grades.map((n) => (
              <button key={n} aria-pressed={g === n} onClick={() => change(n)}>
                {n}
              </button>
            ))}
          </div>
        </div>
        {g >= 11 && (
          <Field
            label="Stream"
            options={["Science", "Commerce", "Arts"]}
            value={d.stream || "Science"}
            onChange={(stream) => patch({ stream })}
          />
        )}
        <div className="between">
          <h2>Today’s 20-minute plan</h2>
          <small>
            {
              [
                "Multi-grade study",
                "Ferry catch-up",
                "Morning or evening study",
              ][regions.indexOf(r) >> 1]
            }{" "}
            · 10 min reading + 10 min practice
          </small>
        </div>
        {d.members.filter((m) => m.role === "Learner").length > 0 && (
          <Field
            label="Current learner"
            value={d.student || 0}
            options={d.members
              .filter((m) => m.role === "Learner")
              .map((m, i) => [
                i,
                (m.nick || "Learner " + (i + 1)) + " · Grade " + m.grade,
              ])}
            onChange={(v) => {
              const student = +v;
              patch({
                student,
                individual: { ...d.individual, [d.student || 0]: scores },
                scores: d.individual?.[student] || {},
                grade: d.members.filter((m) => m.role === "Learner")[student]
                  .grade,
              });
              set(0);
            }}
          />
        )}
        {d.classes?.some((c) => c.assign.length > 0) && (
          <Group title="Class assignments">
            {d.classes.flatMap((c) =>
              c.assign.map((id) => (
                <Link key={c.code + id} to={"/learn/lesson/" + id}>
                  {c.name} · {lessons[id - 1].title}
                </Link>
              )),
            )}
          </Group>
        )}
        <div className="dual">
          {items.map((x, i) => (
            <Group key={x.id} title={x.title}>
              <Link to={"/learn/" + g + "/" + x.subject}>{x.subject}</Link>
              <p>
                Mastery {scores[x.id]?.level || 0}/3 ·{" "}
                {scores[x.id]?.next < Date.now() ? "Review due" : "5 questions"}
              </p>
              <div className="row">
                <A to={"/learn/lesson/" + x.id}>Start lesson</A>
                <A kind="light" to={"/learn/practice/" + x.id}>
                  Practise
                </A>
                <button className="light" onClick={() => set(i)}>
                  Preview cover
                </button>
              </div>
            </Group>
          ))}
        </div>
        <div className="row">
          <button
            onClick={async () => {
              await write("pinned:grade" + g, { v: items });
              toast("Grade " + g + " saved for offline study.");
            }}
          >
            Save grade offline
          </button>
          <small>
            Both lessons · {Math.ceil(JSON.stringify(items).length / 1024)} KB
          </small>
        </div>
      </div>
    </main>
  );
}
