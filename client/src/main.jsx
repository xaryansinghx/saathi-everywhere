import React, { useState, useEffect, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { MotionConfig } from "framer-motion";
import {
  Sunrise,
  BookOpen,
  Sprout,
  HeartPulse,
  BusFront,
  BellRing,
  Landmark,
  Sparkles,
  Globe2,
  Menu,
  UserRound,
  MapPin,
  ChevronDown,
  Mountain,
  Waves,
  Sun,
  Settings,
  ChartNoAxesCombined,
  Search,
  Send,
  ChevronRight,
  Accessibility,
  UsersRound,
} from "lucide-react";
import {
  sky,
  regions,
  terrains,
  lessons,
  facilities,
  services,
  schools,
  crops,
  alerts,
  knowledge,
} from "../../shared/data";
import { matchAlerts, triage, sensitive } from "../../shared/rules";
import {
  read,
  write,
  post,
  useOnline,
  packs,
  cachePacks,
  say,
} from "./lib/store";
import { C, useApp, Field, Modal, A, Hear, Speak, Page } from "./ui";
import "./style.css";
import Chat from "./pages/Chat";
import Alerts, { Drill } from "./pages/Alerts";
import Account from "./pages/Account";
import Learn from "./pages/Learn";
import Care from "./pages/Care";
import Travel from "./pages/Travel";
import Civic from "./pages/Civic";
const Farm = lazy(() => import("./pages/Farm")),
  Scene = lazy(() => import("./pages/Scene"));
const modules = [
  ["Pathshala", "/learn", BookOpen, "#ffdb9b"],
  ["Krishi Map", "/farm", Sprout, "#bdecab"],
  ["Swasthya Setu", "/health", HeartPulse, "#ffac9f"],
  ["Gati", "/mobility", BusFront, "#a6d9fd"],
  ["Sachet", "/alerts", BellRing, "#ffcc81"],
  ["Seva Kendra", "/services", Landmark, "#ddc6ff"],
];
function Header() {
  const { t, setOverlay, d, home, openChat } = useApp();
  return (
    <header className="top">
      <Link to="/" className="brand" aria-label="Saathi home">
        <svg
          width="42"
          height="42"
          viewBox="6 6 52 52"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2.8"
        >
          <path d="M11 37h42M19 44h26M28 51h8M32 10v7M14 18l5 5M50 18l-5 5M8 29l5 1M56 29l-5 1" />
          <path d="M20 36a12 12 0 0 1 24 0" fill="currentColor" />
        </svg>
        Saathi
      </Link>
      <nav className="glass">
        {modules.map(([name, to]) => (
          <Link key={to} to={to}>
            {name}
          </Link>
        ))}
        <button onClick={() => openChat()}>
          <Sparkles size={17} />
          {t[13]}
        </button>
      </nav>
      <div className="utilities">
        <button className="language" onClick={() => setOverlay("language")}>
          <Globe2 size={19} />
          <span>{t[0]}</span>
          <ChevronDown size={15} />
        </button>
        <button
          className="round glass person"
          aria-label="Household and settings"
          onClick={() => setOverlay("menu")}
        >
          <UserRound size={21} />
        </button>
        <button
          className="round glass menu"
          aria-label="Menu"
          onClick={() => setOverlay("menu")}
        >
          <Menu />
        </button>
      </div>
    </header>
  );
}
function Home() {
  const {
      d,
      t,
      r,
      patch,
      on,
      openChat,
      setOverlay,
      urgent,
      choose,
      bytes,
      toast,
    } = useApp(),
    [query, set] = useState(""),
    [focus, foc] = useState(false),
    nav = useNavigate();
  const selected = sky.indexOf(d.terrain),
    icons = [Mountain, Waves, Sun];
  const results =
    query.trim() && !sensitive.test(query)
      ? [
          ...modules.map(([n, to], i) => [n, to, t[i + 7]]),
          ...lessons.map((l) => [
            l.title,
            "/learn/lesson/" + l.id,
            "Grade " + l.grade + " " + l.subject,
          ]),
          ...services.map((s) => [s.name, "/services/" + s.id, s.category]),
          ...facilities
            .filter((x) => x.code === d.code)
            .map((f) => [f.name, "/health/facilities", f.services.join(" ")]),
          ...schools
            .filter((x) => x.code === d.code)
            .map((s) => [s.name, "/schools", "School"]),
          ...crops.map((c) => [c.name, "/farm", "Crop calendar"]),
          ...knowledge
            .slice(32)
            .map((k) => [
              k.title,
              "/" + (k.domain === "civic" ? "services" : k.domain),
              k.body,
            ]),
        ]
          .filter((row) =>
            row.join(" ").toLowerCase().includes(query.toLowerCase().trim()),
          )
          .slice(0, 4)
      : [];
  const ask = (msg) => {
    if (sensitive.test(msg) && triage(msg) !== "Emergency now")
      return toast("Please remove private numbers and contact details.");
    openChat(msg);
    set("");
  };
  const grade = d.members?.filter((x) => x.grade)[d.student || 0]?.grade;
  return (
    <main className="landing">
      <div className="intro">
        <Link to="/alerts" className="advisory glass">
          <BellRing size={16} />
          {urgent ? (
            <>
              {urgent.event}
              <i />
              {urgent.demo ? "Demo alert" : urgent.severity}
            </>
          ) : (
            "Regional alerts"
          )}
          <ChevronRight size={16} />
        </Link>
        <h1>
          {d.language === "en" ? (
            <>
              How can I help you <em>today?</em>
            </>
          ) : (
            t[2]
          )}
        </h1>
        <div className="quick">
          <form
            className="glass search"
            onSubmit={(e) => {
              e.preventDefault();
              ask(query);
            }}
          >
            <Sparkles className="spark" size={24} />
            <input
              autoComplete="off"
              onFocus={() => foc(true)}
              onBlur={() => setTimeout(() => foc(false), 180)}
              placeholder={t[3]}
              aria-label="Search or ask Saathi"
              maxLength={800}
              value={query}
              onChange={(e) => set(e.target.value)}
            />
            {query.trim() ? (
              <button className="mic" aria-label="Ask Saathi" type="submit">
                <Send size={21} />
              </button>
            ) : (
              <Speak onText={ask} />
            )}
          </form>
          {focus && results.length > 0 && (
            <div className="results">
              {results.map(([title, to], i) => (
                <Link key={i} to={to}>
                  <Search size={16} />
                  {title}
                </Link>
              ))}
              <button onClick={() => ask(query)}>
                <Sparkles size={17} />
                {t[13]}
              </button>
            </div>
          )}
        </div>
        <div className="terrains">
          {sky.map((key, i) => {
            const I = icons[i];
            return (
              <button
                key={key}
                aria-pressed={selected === i}
                onClick={() => choose(key)}
              >
                <I size={18} />
                {t[i + 4]}
              </button>
            );
          })}
        </div>
      </div>
      <div className="shelf">
        {modules.map(([name, to, I, color], i) => (
          <Link key={to} className="glass tile" to={to}>
            <I style={{ color }} strokeWidth={1.65} size={32} />
            <strong>{name}</strong>
            <span>
              {i === 0 && grade ? "Grade " + grade + " · Daily path" : t[i + 7]}
            </span>
          </Link>
        ))}
      </div>
      <footer>
        <div>
          <button onClick={() => setOverlay("region")}>
            <MapPin size={17} />
            {r.name}
            <ChevronDown size={15} />
          </button>
          <b />
          <button onClick={() => nav("/settings")}>
            <i className={on ? "online" : "offline"} />
            {on ? t[16] : t[17]}
          </button>
        </div>
        <div>
          <Link to="/impact">
            <ChartNoAxesCombined size={17} />
            My impact
          </Link>
          <b />
          <Hear>{t[14]}</Hear>
          <b />
          <Link to="/settings">
            <Settings size={17} />
            {t[15]}
          </Link>
        </div>
      </footer>
    </main>
  );
}
const defaults = {
  language: "en",
  terrain: "hill_forest",
  code: "EH",
  grade: 1,
  access: {},
  events: [],
  members: [],
  messages: [],
  sync: false,
};
function Site({ initial, active }) {
  const [d, setD] = useState({ ...defaults, ...initial }),
    [overlay, setOverlay] = useState(""),
    [notice, show] = useState(""),
    [chat, setChat] = useState({}),
    [bytes, setBytes] = useState(0),
    [severe, setSevere] = useState(null),
    [install, setInstall] = useState(null);
  const [idx, setIdx] = useState(active),
    ref = useRef(null),
    syncing = useRef(false),
    on = useOnline(),
    loc = useLocation(),
    home = loc.pathname === "/",
    path = loc.pathname.split("/")[1],
    nav = useNavigate();
  const patch = (change) =>
    setD((old) => ({
      ...old,
      ...(typeof change === "function" ? change(old) : change),
    }));
  const t = packs[d.language],
    r = regions.find((x) => x.code === d.code) || regions[0];
  const urgent = matchAlerts([...(d.broadcasts || []), ...alerts], d.code).find(
    (a) =>
      /severe|extreme/i.test(a.severity) ||
      !Object.keys(d.muted || {}).some(
        (k) =>
          k.startsWith(d.code) &&
          d.muted[k] &&
          a.event.toLowerCase().startsWith(k.slice(2).replaceAll("_", " ")),
      ),
  );
  const toast = (msg) => {
    show(msg);
    clearTimeout(ref.current);
    ref.current = setTimeout(() => show(""), 4000);
  };
  const choose = (terrain, code) => {
    patch({
      terrain,
      code: code || regions.find((r) => r.terrain === terrain).code,
    });
    setOverlay("");
  };
  function openChat(message = "", mode = "auto") {
    setChat({ message, mode, key: Date.now() });
    if (path !== "chat") setOverlay("chat");
  }
  const record = (type, data = {}) =>
    patch((old) => ({
      events: [
        {
          key: crypto.randomUUID(),
          at: Date.now(),
          code: old.code,
          type,
          data,
          offline: !navigator.onLine,
          pending: old.sync,
        },
        ...old.events,
      ],
    }));
  const switchHouse = async (id) => {
    if (syncing.current)
      return toast("Finish the current sync before switching.");
    const next = await read("home" + id);
    setD({ ...defaults, ...next });
    setIdx(id);
    nav("/");
  };
  useEffect(() => {
    write("home" + idx, d).catch(() =>
      toast("Device storage is full. Changes may be lost."),
    );
    document.documentElement.lang = d.language;
  }, [d, idx]);
  useEffect(() => {
    cachePacks()
      .then(setBytes)
      .catch(() => toast("Offline storage is unavailable."));
    const fn = (e) => {
      e.preventDefault();
      setInstall(e);
    };
    window.addEventListener("beforeinstallprompt", fn);
    return () => window.removeEventListener("beforeinstallprompt", fn);
  }, []);
  useEffect(() => {
    setOverlay("");
    setChat({});
    window.scrollTo(0, 0);
    window.speechSynthesis?.cancel();
    if (d.access.voice) {
      const tm = setTimeout(
        () =>
          say(
            document.querySelector("main")?.innerText || "",
            d.language,
            toast,
          ),
        480,
      );
      return () => clearTimeout(tm);
    }
  }, [loc.pathname]);
  useEffect(() => {
    if (on) {
      const check = () =>
        fetch("/api/alerts")
          .then((x) => x.json())
          .then((list) => {
            if (Array.isArray(list))
              patch({
                broadcasts: list.filter((a) => !a.demo),
                checkedAt: Date.now(),
              });
          })
          .catch(() => {});
      check();
      const tm = setInterval(check, 300000);
      return () => clearInterval(tm);
    }
  }, [on, idx]);
  useEffect(() => {
    if (
      urgent &&
      !urgent.demo &&
      /severe|extreme/i.test(urgent.severity) &&
      !d.ack?.includes(urgent.id)
    )
      setSevere(urgent);
  }, [urgent?.id]);
  const pending = d.events.filter((e) => e.pending);
  async function sync() {
    if (syncing.current || !on || !d.sync || idx !== 0) return;
    syncing.current = true;
    try {
      let token = d.csrf;
      if (!token) {
        token = (
          await post("household", {
            code: d.code,
            terrain: d.terrain,
            language: d.language,
            consent: true,
            share: !!d.share,
          })
        ).csrf;
        patch({ csrf: token });
      }
      if (pending.length) {
        const batch = pending
          .slice(-50)
          .map(({ pending, offline, ...rest }) => rest);
        await post("sync", batch, token);
        patch((old) => ({
          events: old.events.map((e) =>
            batch.some((x) => e.key === x.key) ? { ...e, pending: false } : e,
          ),
        }));
      }
    } catch (e) {
      if (e.message === "401")
        toast("Session expired. Review sync in settings.");
      else toast("Sync paused. Entries are saved on this device.");
    } finally {
      syncing.current = false;
    }
  }
  useEffect(() => {
    sync();
    const timer = setInterval(sync, 90000);
    return () => clearInterval(timer);
  }, [pending.length, on, d.sync, idx]);
  const open = d.terrain,
    skyStyle = terrains[open].palette;
  const reduced =
    d.access.reduced ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const data = {
    d,
    patch,
    record,
    t,
    toast,
    r,
    urgent,
    on,
    choose,
    setOverlay,
    openChat,
    home,
    bytes,
    install,
    setInstall,
    switchHouse,
    idx,
    pending,
    sync,
    setSevere,
    reduced,
  };
  const menuItems = [
    ...modules,
    ...[
      ["My household", "/start", UserRound],
      ["Settings", "/settings", Settings],
      ["Saathi Mitra", "/mitra", UsersRound],
      ["My impact", "/impact", ChartNoAxesCombined],
      ["Safety & privacy", "/safety", Accessibility],
    ],
  ];
  return (
    <MotionConfig reducedMotion={reduced ? "always" : "user"}>
      <C.Provider value={data}>
        <div
          className={[
            "app",
            home ? "home" : path,
            "lang-" + d.language,
            ...Object.keys(d.access).filter((k) => d.access[k]),
            severe ? "dim" : "",
          ].join(" ")}
          style={{
            "--primary": skyStyle.primary,
            "--ground": skyStyle.ground,
            "--accent": skyStyle.accent,
            "--photo": "url(/" + open + ".webp)",
          }}
        >
          {home && (
            <div className="views">
              {sky.map((k) => (
                <div
                  key={k}
                  style={{
                    opacity: k === open ? 1 : 0,
                    backgroundImage: "url(/" + k + ".webp)",
                  }}
                />
              ))}
              {!reduced &&
                navigator.hardwareConcurrency >= 6 &&
                (!navigator.deviceMemory || navigator.deviceMemory >= 4) && (
                  <Suspense fallback={null}>
                    <Scene terrain={open} />
                  </Suspense>
                )}
            </div>
          )}
          <Header />
          {!home && (
            <div className="crumb">
              <Link to="/">{t[25]}</Link>
              <span>/</span>
              <Link to={"/" + path}>
                {modules.find((m) => m[1] === "/" + path)?.[0] ||
                  path.replaceAll("-", " ")}
              </Link>
              <button className="place" onClick={() => setOverlay("region")}>
                <MapPin size={15} />
                {r.name}
                <ChevronDown size={16} />
              </button>
              <Hear />
            </div>
          )}
          {!home && !on && (
            <div className="banner">Offline · Using saved guidance</div>
          )}
          {!home && !["en", "hi"].includes(d.language) && (
            <div className="banner">
              Partial translation · कुछ जानकारी हिन्दी या अंग्रेज़ी में है।
            </div>
          )}
          <Suspense fallback={<div className="page">Opening…</div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/chat" element={<Chat key={chat.key} {...chat} />} />
              {[
                ["alerts", Alerts],
                ["learn", Learn],
                ["teacher", Learn],
                ["schools", Learn],
                ["health", Care],
                ["farm", Farm],
                ["mobility", Travel],
                ["services", Civic],
                ...["settings", "impact", "mitra", "safety", "start"].map(
                  (p) => [p, Account],
                ),
              ].map(([path, Component]) => (
                <Route
                  path={"/" + path + "/*"}
                  element={
                    <Component
                      key={
                        loc.pathname +
                        "-" +
                        idx +
                        (["farm", "mobility", "health", "alerts"].includes(path)
                          ? d.code
                          : "")
                      }
                    />
                  }
                  key={path}
                />
              ))}
              <Route
                path="*"
                element={
                  <Page title="Page not found">
                    <A to="/">Home</A>
                  </Page>
                }
              />
            </Routes>
          </Suspense>
          {!home && path !== "chat" && (
            <button className="float" onClick={() => openChat()}>
              <Sparkles size={21} />
              {t[13]}
            </button>
          )}
          {overlay && (
            <Modal
              title={
                {
                  menu: "Saathi",
                  language: "Language",
                  region: "Choose region",
                  chat: t[13],
                }[overlay]
              }
              close={() => setOverlay("")}
              drawer={overlay === "chat"}
            >
              {overlay === "chat" ? (
                <Chat {...chat} drawer />
              ) : overlay === "menu" ? (
                <>
                  <div className="menuitems">
                    {menuItems.map(([n, to, I]) => (
                      <Link to={to} key={to} onClick={() => setOverlay("")}>
                        <I size={19} />
                        {n}
                      </Link>
                    ))}
                  </div>
                  <A to="/chat">
                    <Sparkles size={18} />
                    {t[13]}
                  </A>
                </>
              ) : overlay === "language" ? (
                Object.entries(packs).map(([k, v]) => (
                  <button
                    key={k}
                    className={"option " + (d.language === k ? "chosen" : "")}
                    onClick={() => {
                      patch({ language: k });
                      setOverlay("");
                    }}
                  >
                    {v[0]}
                  </button>
                ))
              ) : (
                regions.map((x) => (
                  <button
                    key={x.code}
                    className={"option " + (r.code === x.code ? "chosen" : "")}
                    onClick={() => choose(x.terrain, x.code)}
                  >
                    {x.name} · {t[4 + sky.indexOf(x.terrain)]}
                  </button>
                ))
              )}
            </Modal>
          )}
          {severe && <Drill alert={severe} />}
          {notice && (
            <div role="status" className="toast">
              {notice}
            </div>
          )}
        </div>
      </C.Provider>
    </MotionConfig>
  );
}
class Boundary extends React.Component {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="page panel">
        <h1>This page couldn’t open.</h1>
        <a href="/">Return home</a>
      </div>
    ) : (
      this.props.children
    );
  }
}
async function start() {
  const active = 0;
  const initial = await read("home" + active).catch(() => null);
  createRoot(document.getElementById("root")).render(
    <Boundary>
      <BrowserRouter>
        <Site active={active} initial={initial} />
      </BrowserRouter>
    </Boundary>,
  );
}
start();
