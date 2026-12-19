import React, { useState, useEffect, useRef } from "react";
import { Send, Sparkles, ImagePlus, Expand, Trash2 } from "lucide-react";
import { A, Speak, Hear, Field, useApp, Feedback, Locale } from "../ui";
import { response, sensitive, triage } from "../../../shared/rules";
import { knowledge } from "../../../shared/data";
import { say } from "../lib/store";
export function Answer({ card, simple = false }) {
  return (
    <div className={"answer " + (card.emergency ? "emergency" : "")}>
      <h3>{card.summary_line}</h3>
      {card.steps.slice(0, simple ? 1 : 3).map((s, i) => (
        <p key={i}>{s.text}</p>
      ))}
      <div className="row">
        {card.action_cards.map(({ route, label }) =>
          route.startsWith("tel:") ? (
            <a key={route} href={route} className="btn danger">
              {label}
            </a>
          ) : (
            <A key={route} to={route}>
              {label}
            </A>
          ),
        )}
        <Hear text={card.audio_script} />
      </div>
      <small>
        {card.disclaimer} · {card.confidence} confidence
      </small>
      {card.source_chunk_ids.map((id) => {
        const k = knowledge.find((x) => x.id === id);
        return k ? (
          <a
            className="small"
            target="_blank"
            rel="noreferrer"
            key={id}
            href={k.source_url}
          >
            {k.source_name}
          </a>
        ) : null;
      })}
      {card.escalate && !card.emergency && (
        <A to="/mitra" kind="light">
          Ask a local Mitra
        </A>
      )}
    </div>
  );
}
export default function Chat({ message = "", mode = "auto", drawer }) {
  const { d, t, patch, toast, on, r, setOverlay } = useApp(),
    [value, set] = useState(""),
    [m, setM] = useState(mode),
    [busy, wait] = useState(false),
    [simple, simplify] = useState(false),
    bottom = useRef(),
    sent = useRef(false),
    [photo, setPhoto] = useState(null);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  const send = async (msg, full = false) => {
    msg = msg.trim();
    if (!msg || busy) return;
    const q = {
      message: msg,
      mode: m,
      language: ["or", "bn", "sat"].includes(d.language) ? "hi" : d.language,
      grade: +d.grade,
      code: r.code,
      full,
    };
    let card = response(q, d.broadcasts);
    if (sensitive.test(msg) && !card.emergency) {
      set("");
      return toast("Remove any personal details.");
    }
    set("");
    simplify(false);
    wait(true);
    setPhoto(null);
    let reason = "Device guide";
    if (on && !card.emergency && d.ai && !sensitive.test(msg))
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(q),
          signal: AbortSignal.timeout(22000),
        });
        if (res.ok) {
          card = JSON.parse((await res.text()).split("event: card\ndata: ")[1]);
          reason = "Saathi guide";
        }
      } catch {}
    patch((old) => ({
      messages: [
        ...old.messages.slice(-15),
        { msg: sensitive.test(msg) ? "Emergency" : msg, card, reason, full },
      ],
    }));
    wait(false);
    if (d.access.voice) say(card.audio_script, d.language, toast);
  };
  useEffect(() => {
    if (!sent.current && message) {
      sent.current = true;
      send(message);
    }
  }, []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [d.messages.length, busy]);
  const last = d.messages.at(-1),
    intro = !last && !busy;
  return (
    <section className={drawer ? "chatbox mini" : "chatbox fullchat"}>
      <div className="chatbody">
        <div className="between">
          <select
            className="mode"
            aria-label="Guide mode"
            value={m}
            onChange={(e) => setM(e.target.value)}
          >
            {["auto", "tutor", "farm", "health", "civic", "safety"].map((k) => (
              <option key={k} value={k}>
                {k === "auto" ? "Auto mode" : k.toUpperCase()}
              </option>
            ))}
          </select>
          <div className="row">
            {drawer && (
              <A kind="light round" to="/chat" aria-label="Full screen">
                <Expand size={18} />
              </A>
            )}
            {last && (
              <button
                onClick={() => patch({ messages: [] })}
                aria-label="Clear conversation"
                className="light round"
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        </div>
        {intro ? (
          <div className="chathello">
            <Sparkles size={34} />
            <h1>{t[2]}</h1>
            <p>
              {r.name} · {on && d.ai ? "Online guide" : "On-device guide"}
            </p>
          </div>
        ) : (
          <div className="history">
            {d.messages.map(({ msg, card, reason }, i) => (
              <article className="stack" key={i}>
                <div className="bubble">{msg}</div>
                <Answer
                  card={card}
                  simple={simple && i === d.messages.length - 1}
                />
                <small>{reason}</small>
              </article>
            ))}
            {busy && <div>Checking guidance…</div>}
            <div ref={bottom} />
          </div>
        )}
        {["or", "bn", "sat"].includes(d.language) && (
          <small>हिन्दी में जवाब · Hindi fallback</small>
        )}
        <div className="row">
          {intro
            ? [
                "Find a lesson",
                "Plan a journey",
                "Check alerts",
                "Find a clinic",
              ].map((q) => (
                <button key={q} className="light" onClick={() => send(q)}>
                  {q}
                </button>
              ))
            : last && (
                <>
                  <button className="light" onClick={() => simplify(!simple)}>
                    {simple ? "All steps" : "Say it simpler"}
                  </button>
                  {last.card.action_cards[0].route.includes("lesson") &&
                    !last.full && (
                      <button onClick={() => send(last.msg, true)}>
                        Explain fully
                      </button>
                    )}
                </>
              )}
        </div>
        {photo && (
          <div className="row">
            <img src={photo} width="60" alt="Your attachment" />
            <small>
              Local preview only. Describe the image in your question.
            </small>
            <A to="/farm?tab=Crop+watch">Crop photo guide</A>
          </div>
        )}
        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            send(value);
          }}
        >
          <label className="attach" title="Attach a photo">
            <ImagePlus size={21} />
            <input
              type="file"
              accept="image/jpeg,image/webp"
              aria-label="Attach photo"
              onChange={(e) => {
                const f = e.target.files[0];
                if (f && f.size < 2097152) setPhoto(URL.createObjectURL(f));
                else toast("Choose a photo under 2 MB.");
              }}
            />
          </label>
          <input
            aria-label="Question"
            placeholder={t[3]}
            maxLength={800}
            value={value}
            onChange={(e) => set(e.target.value)}
          />
          {value.trim() ? (
            <button className="round" disabled={busy} aria-label="Send">
              <Send size={19} />
            </button>
          ) : (
            <Speak onText={send} />
          )}
        </form>
        <small>Keep names, numbers and private details out of chat.</small>
      </div>
    </section>
  );
}
