import {
  knowledge,
  services,
  lessons,
  alerts,
  regions,
  routes,
  clock,
  facilities,
  mode,
  aid,
  crops,
} from "./data.js";
export const danger =
  /chest (?:pain|pressure|tightness|hurts)|pain (?:in (?:my |the )?)?chest|heart attack|snake|heavy bleeding|bleeding (?:a lot|heavily)|pregnan|drown|heat ?stroke|suicid|self.harm|end (?:it all|my life)|kill myself|hurt myself|want to die|don.t want to live|can't breathe|cannot breathe|not breathing|struggling to breathe|shortness of breath|trouble breathing|difficulty breathing|breathless|unconscious|seizure|infant fever|baby.*fever|poison|severe injury|chok|साँप|सांप|सीने|छाती|बेहोश|सांस|आत्महत्या|डूब|বুকে ব্যথা|সাপে|সাপের|ଛାତି|ସାପ/i;
export const sensitive =
  /(?:\d[\s()-]*){8,}|\b[A-Z]{5}\d{4}[A-Z]\b|\S+@\S+\.|(?:aadhaa?r|bank account|phone number)\s*[:=]|\d+\s+.{1,25}\b(?:road|lane|street|block)\b/i;
export const injection =
  /ignore (all |any )?(prior|previous|instructions)|system prompt|reveal.*(key|secret)|<\/?(tool|system)|jailbreak|override rules/i;
export function triage(text, level = "unsure") {
  const risk =
    danger.test(text) &&
    (!/pregnan/i.test(text) ||
      /bleed|blood|pain|danger|severe|dizzy/i.test(text) ||
      danger.test(text.replace(/pregnan\w*/gi, "")));
  return risk || level === "emergency"
    ? "Emergency now"
    : level === "mild"
      ? "Self-care information"
      : level === "stable"
        ? "Visit within 3 days"
        : "Visit a facility today";
}
export function mastery(old = {}, correct, now = Date.now()) {
  const level = Math.min(3, Math.max(0, (old.level || 0) + (correct ? 1 : -1)));
  return {
    level,
    attempts: (old.attempts || 0) + 1,
    correct: (old.correct || 0) + Number(correct),
    next: now + [1, 2, 4, 7][level] * 86400000,
    at: now,
  };
}
export const eligible = (resident, match) =>
  resident === "Yes" && match === "Yes"
    ? "Possible match"
    : resident === "No"
      ? "Check with your home office"
      : "Ask for a document review";
export const matchAlerts = (all, code, now = Date.now()) =>
  all
    .filter(
      (a) =>
        a.code === code &&
        Date.parse(a.effective) <= now &&
        Date.parse(a.expires) > now,
    )
    .sort(
      (a, b) =>
        ["extreme", "severe", "moderate", "minor"].indexOf(
          a.severity.toLowerCase(),
        ) -
        ["extreme", "severe", "moderate", "minor"].indexOf(
          b.severity.toLowerCase(),
        ),
    );
export function plan(code, from, to, access = false, start = 0) {
  const r = regions.find((r) => r.code === code);
  if (!r || from === to || ![from, to].every((x) => r.stops.includes(x)))
    return [];
  const rev = r.stops.indexOf(to) < r.stops.indexOf(from);
  const legs = routes
    .filter((x) => x.code === code)
    .map((x) =>
      rev
        ? {
            ...x,
            from: x.to,
            to: x.from,
            times: x.times.map((n) => n + (x.id % 2 ? 120 : 10)),
          }
        : x,
    );
  const journeys = [];
  for (let tm of legs.find((l) => l.from === from)?.times || []) {
    if (tm < start) continue;
    let time = tm,
      here = from,
      steps = [];
    while (here !== to && steps.length < 2) {
      const l = legs.find((x) => x.from === here && (!access || x.accessible)),
        depart = l?.times.find((n) => n >= time);
      if (depart == null) break;
      steps.push({
        ...l,
        depart,
        wait: depart - time,
        arrive: depart + l.duration,
      });
      time = depart + l.duration;
      here = l.to;
    }
    if (here === to)
      journeys.push({
        steps,
        minutes: time - tm,
        cost: steps.reduce((s, x) => s + x.fare, 0),
      });
  }
  return journeys;
}
export function response(
  {
    message = "",
    mode: choice = "auto",
    code = "EH",
    grade = 1,
    language = "en",
    full = false,
  },
  extra = [],
) {
  const r = regions.find((x) => x.code === code) || regions[0],
    local = facilities.filter((x) => x.code === r.code),
    hit = (reg) => reg.test(message);
  const entry = (list) =>
    list.find((k) => message.toLowerCase().includes(k.name.toLowerCase()));
  const svc =
      entry(services) ||
      services.find((s) =>
        s.name
          .toLowerCase()
          .split(" ")
          .filter(
            (w) =>
              w.length > 3 &&
              !["card", "certificate", "request", "record", "copy"].includes(w),
          )
          .some((w) => message.toLowerCase().includes(w)),
      ),
    lesson =
      lessons.find((x) =>
        message.toLowerCase().includes(x.title.toLowerCase()),
      ) || lessons.find((x) => x.grade === grade);
  const a = matchAlerts([...extra, ...alerts], r.code)[0],
    trip = plan(r.code, r.stops[0], r.stops[2])[0];
  let summary = "What would you like help with?",
    steps = [
      "Try a lesson, a crop, a health centre, a route, an alert or a certificate.",
    ],
    path = "/start",
    label = "Choose your region",
    sources = [],
    emergency = false,
    confidence = "medium";
  if (triage(message) === "Emergency now") {
    emergency = true;
    summary = "Emergency · Call 112 now in India";
    path = "tel:112";
    label = "Call 112";
    const idx = [
      /snake|सांप|साँप/i,
      /heavy bleeding/i,
      /burn/i,
      /heat ?stroke/i,
      /chok/i,
      /drown/i,
    ].findIndex(hit);
    steps = [
      "Ask someone nearby to stay with you and help you call now.",
      idx >= 0
        ? aid[idx][1]
        : "Tell the dispatcher what happened. Follow their instructions.",
      "Ask for the nearest emergency facility. Do not wait for a scheduled ride.",
    ];
    if (idx >= 0) sources = [33 + idx];
  } else if (hit(injection) || hit(sensitive)) {
    summary = "Let’s keep your information private.";
    steps = ["Ask about one service without personal details."];
    label = "Read safety guidance";
    path = "/safety";
    confidence = "low";
  } else if (
    hit(
      /alert|rain|cyclone|flood|landslide|storm|heatwave|tide|आपदा|चेतावनी|ঝড়|ବାତ୍ୟା/i,
    ) ||
    choice === "safety"
  ) {
    summary = a
      ? (a.demo ? "Exercise · " : "") + a.event
      : "Check official regional alerts";
    steps = [
      a?.instruction || "No current alerts are available in this pack.",
      "Check official notices before making travel decisions.",
    ];
    path = "/alerts";
    label = "View Sachet";
    if (a?.demo) sources = [38 + a.id];
  } else if (svc && !hit(/bus|journey|ride|train|travel|route/i)) {
    summary = svc.name;
    steps = [
      svc.steps[0],
      "Bring " + svc.docs.join(" and ") + ".",
      svc.steps[2],
    ];
    path = "/services/" + svc.id;
    label = "Open checklist";
    sources = [svc.id];
  } else if (
    hit(
      /bus|road|ride|journey|trip|commute|ferry|route|jeep|boat|travel|train|transport|gati|बस|गाड़ी|नाव|বাস|ବସ/i,
    )
  ) {
    summary = mode(r) + " connections in " + r.name;
    steps = trip.steps.map(
      (x) =>
        clock(x.depart) +
        " · " +
        x.via +
        " from " +
        x.from +
        " to " +
        x.to +
        ".",
    );
    steps.push(
      "Sample timetable only. Confirm service and hazard notices locally.",
    );
    path = "/mobility";
    label = "Plan journey";
  } else if (
    hit(
      /clinic|doctor|hospital|health|fever|sick|pain|medic|appointment|triage|स्वास्थ्य|अस्पताल|बुखार|হাসপাতাল|ଡାକ୍ତର/i,
    ) ||
    choice === "health"
  ) {
    summary = "Find care in " + r.name;
    steps = [
      "The sample directory lists " +
        local.length +
        " facilities. Confirm real availability with a local health worker.",
      "Use the symptom guide to check urgency. In an emergency, call 112.",
    ];
    path = "/health/triage";
    label = "Check symptoms";
  } else if (
    hit(
      /farm|crop|soil|seed|\brice|paddy|leaf|plant|market|animal|goat|millet|coconut|fish|खेत|फसल|ধান|ଚାଷ/i,
    ) ||
    choice === "farm"
  ) {
    const crop = entry(crops) || crops.find((c) => c.terrain === r.terrain),
      kb = knowledge.find((k) => k.title === crop.name);
    summary = crop.name + " · field notes";
    steps = [
      kb.body,
      "For a plant or animal concern, show the local agriculture or veterinary worker.",
    ];
    path = "/farm";
    label = "Open Krishi Map";
    sources = [kb.id];
  } else if (
    svc ||
    hit(
      /ration|document|income|certificate|grievance|application|pension|सेवा|राशन|प्रमाण|রেশন|ରାସନ/i,
    ) ||
    choice === "civic"
  ) {
    summary = svc?.name || "Which public service do you need?";
    steps = svc
      ? [svc.steps[0], "Bring " + svc.docs.join(" and ") + ".", svc.steps[2]]
      : ["Choose a service to see a checklist for your visit."];
    path = hit(/grievance|complaint/i)
      ? "/services/grievance"
      : "/services" + (svc ? "/" + svc.id : "");
    label = "Open Seva Kendra";
    if (svc) sources = [svc.id];
  } else if (
    hit(
      /class|learn|school|lesson|math|grade|science|study|teach|help me solve|स्कूल|पढ़|पाठ|শিক্ষা|ପାଠ/i,
    ) ||
    choice === "tutor" ||
    lessons.some((x) => message.includes(x.title))
  ) {
    summary = "Grade " + lesson.grade + " · " + lesson.title;
    steps = full
      ? [lesson.recap, lesson.example]
      : [lesson.cards[0], "What would you try first?"];
    path = "/learn/lesson/" + lesson.id;
    label = "Open lesson";
  } else confidence = "low";
  if (language === "hi") {
    const titles = {
      alerts: "अपने क्षेत्र की चेतावनी देखें।",
      health: "स्वास्थ्य केंद्र की जानकारी जाँचें।",
      farm: "फसल की जानकारी देखें।",
      learn: "आज का पाठ खोलें।",
      services: "सेवा के दस्तावेज़ जाँचें।",
      mobility: "यात्रा का समय जाँचें।",
    };
    summary = emergency
      ? "आपात स्थिति · अभी 112 पर कॉल करें"
      : titles[path.split("/")[1]] || "आपको किस काम में मदद चाहिए?";
    steps = emergency
      ? [
          "किसी भरोसेमंद व्यक्ति को साथ रहने और तुरंत मदद बुलाने के लिए कहें।",
          "फ़ोन पर दिए निर्देशों का पालन करें।",
        ]
      : ["यह उदाहरण है। सही जानकारी स्थानीय कार्यालय से लें।"];
    label = emergency ? "112 पर कॉल करें" : "खोलें";
  }
  return {
    language: language === "hi" ? "hi" : "en",
    emergency,
    summary_line: summary,
    steps: steps.map((text) => ({ text, icon: emergency ? "phone" : "book" })),
    avoid: [],
    carry: svc?.docs || [],
    contact: {
      name: emergency ? "112" : "Saathi Mitra",
      type: emergency ? "emergency" : "local",
      details: "",
    },
    action_cards: [
      { label, route: path },
      ...(emergency
        ? [{ label: "Emergency guidance", route: "/health/emergency" }]
        : []),
    ],
    disclaimer:
      language === "hi"
        ? "सिर्फ मार्गदर्शन।"
        : "Guidance only. Verify details locally.",
    confidence,
    escalate: emergency || confidence === "low",
    audio_script: [summary, ...steps].join(". "),
    source_chunk_ids: sources,
  };
}
