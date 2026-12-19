import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  Mic,
  Volume2,
  X,
  Phone,
  Check,
  AudioLines,
} from "lucide-react";
import { motion } from "framer-motion";
import { packs, say } from "./lib/store";
import { schemes } from "../../shared/data";
export const C = createContext(null),
  useApp = () => useContext(C);
export function Hear({ text, children }) {
  const { d, t, toast } = useApp();
  return (
    <button
      className="hear"
      title={t[14]}
      aria-label={t[14]}
      onClick={() =>
        say(
          text ||
            document.querySelector("main")?.innerText ||
            document.body.innerText,
          d.language,
          toast,
        )
      }
    >
      <Volume2 size={19} />
      {children}
    </button>
  );
}
export function Speak({ onText }) {
  const { d, toast } = useApp(),
    [busy, set] = useState(false),
    ref = useRef(null);
  useEffect(() => () => ref.current?.abort(), []);
  return (
    <button
      type="button"
      title="Ask by voice"
      aria-label={busy ? "Stop listening" : "Ask by voice"}
      className={"mic " + (busy ? "pulse" : "")}
      onClick={() => {
        if (busy) return ref.current?.stop();
        const R = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!R)
          return toast(
            "Voice input unavailable here. Type your question instead.",
          );
        const r = (ref.current = new R());
        r.lang = d.language + "-IN";
        r.onresult = (e) => onText(e.results[0][0].transcript);
        r.onerror = () =>
          toast(
            "Couldn’t hear you. Check microphone access or type a question.",
          );
        r.onend = () => set(false);
        try {
          r.start();
          set(true);
        } catch {
          set(false);
        }
      }}
    >
      {busy ? <AudioLines /> : <Mic size={24} />}
    </button>
  );
}
export const A = ({ to, children, kind = "", ...rest }) => (
  <Link className={"btn " + kind} to={to} {...rest}>
    {children}
  </Link>
);
export const Call = () => (
  <a href="tel:112" className="btn danger">
    <Phone size={18} />
    Call 112
  </a>
);
export function Modal({ title, close, children, drawer = false }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={drawer ? "drawer" : ""}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={title}
    >
      <div className="dialoginner">
        <div className="between">
          <h2>{title}</h2>
          <button aria-label="Close" className="round ghost" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Field({ label, options, value, onChange, ...rest }) {
  const props = { value, onChange: (e) => onChange(e.target.value), ...rest };
  return (
    <label className="field">
      {label}
      {options ? (
        <span>
          <select {...props}>
            {options.map((o) => {
              const [v, n] = Array.isArray(o) ? o : [o, o];
              return (
                <option key={v} value={v}>
                  {n}
                </option>
              );
            })}
          </select>
          <ChevronDown size={17} />
        </span>
      ) : rest.rows ? (
        <textarea {...props} />
      ) : (
        <input {...props} />
      )}
    </label>
  );
}
export const Toggle = ({ value, onChange, children }) => (
  <label className="toggle">
    <input
      type="checkbox"
      checked={!!value}
      onChange={(e) => onChange(e.target.checked)}
    />
    {children}
  </label>
);
export function Page({ title, sub, children, actions, tag, theme = "" }) {
  return (
    <motion.main
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className={"page " + theme}
    >
      <div className="between heading">
        <div>
          {tag && <small>{tag}</small>}
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
        <div className="row">{actions}</div>
      </div>
      {children}
    </motion.main>
  );
}
export const Group = ({ title, children, className = "" }) => (
  <section className={"panel " + className}>
    {title && <h2>{title}</h2>}
    {children}
  </section>
);
export function Schemes({ domain }) {
  const [yes, set] = useState([]);
  return (
    <Group title="Support finder">
      <p>
        Tick what applies to you. These are sample matches. Check the official
        rules and dates before applying.
      </p>
      {schemes
        .filter((s) => s.domain === domain)
        .map((x) => (
          <div key={x.id}>
            <Toggle
              value={yes.includes(x.id)}
              onChange={(on) =>
                set(on ? [...yes, x.id] : yes.filter((z) => z !== x.id))
              }
            >
              {x.ask}
            </Toggle>
            {yes.includes(x.id) && (
              <p className="note">
                {x.name} · Ask the {x.office} for a document list and
                eligibility review.
              </p>
            )}
          </div>
        ))}
      <a
        href={
          domain === "learn"
            ? "https://scholarships.gov.in/"
            : "https://www.myscheme.gov.in/"
        }
        className="btn light"
        target="_blank"
        rel="noreferrer"
      >
        Check official schemes
      </a>
    </Group>
  );
}
export function Locale({ after }) {
  const { d, patch } = useApp();
  return (
    <Field
      label="Language"
      value={d.language}
      options={Object.entries(packs).map(([k, v]) => [k, v[0]])}
      onChange={(language) => {
        patch({ language });
        after?.();
      }}
    />
  );
}
export function Feedback({ type }) {
  const { d, record } = useApp(),
    [sent, set] = useState(false);
  return sent ? (
    <p role="status">Thank you for sharing.</p>
  ) : (
    <div className="row">
      <b>Did this help?</b>
      {["Yes", "Partly", "No"].map((answer) => (
        <button
          className="light"
          key={answer}
          onClick={() => {
            record("feedback", { answer, module: type });
            set(true);
          }}
        >
          {answer}
        </button>
      ))}
    </div>
  );
}
