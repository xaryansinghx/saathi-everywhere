import React, { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  MapContainer,
  ImageOverlay,
  Polygon,
  Polyline,
  useMapEvents,
  useMap,
  CircleMarker,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
  A,
  Group,
  Field,
  Page,
  Toggle,
  Schemes,
  useApp,
  Hear,
  Feedback,
} from "../ui";
import {
  crops,
  market,
  dateStr,
  stages,
  knowledge,
} from "../../../shared/data";
import { sensitive } from "../../../shared/rules";
import { PlotInput } from "../../../shared/schemas";
import { post } from "../lib/store";
import { LocateFixed, Plus, Leaf, Tractor, Store } from "lucide-react";
const area = (points) =>
  (Math.abs(
    points.reduce((n, [x, y], i) => {
      const [xx, yy] = points[(i + 1) % points.length];
      return n + (x * yy - y * xx);
    }, 0),
  ) *
    111320 ** 2 *
    Math.cos((points[0][0] * Math.PI) / 180)) /
  20000;
function MapClicks({ add, points }) {
  const map = useMapEvents({ click: (e) => add([e.latlng.lat, e.latlng.lng]) });
  useEffect(() => {
    if (points.length && !map.getBounds().contains(points.at(-1)))
      map.panTo(points.at(-1));
  }, [points]);
  return null;
}
function stage(p) {
  const crop = crops.find((c) => c.name === p.crop);
  return crop
    ? stages[
        Math.max(
          0,
          crop.days.filter(
            (d) => d <= (Date.now() - Date.parse(p.date)) / 86400000,
          ).length - 1,
        )
      ]
    : "Review";
}
function Draw() {
  const { d, r, patch, toast } = useApp(),
    nav = useNavigate(),
    available = crops.filter((c) => c.terrain === r.terrain),
    [points, set] = useState([]),
    [name, type] = useState(""),
    [crop, select] = useState(available[0].name),
    [date, when] = useState(dateStr()),
    [irrigation, water] = useState("Rainfed"),
    [soil, note] = useState(""),
    [gps, watch] = useState(false),
    [lat, lng] = r.center;
  const add = (point) =>
    set((old) => (old.length >= 200 ? old : [...old, point]));
  useEffect(() => {
    if (gps && navigator.geolocation) {
      const id = navigator.geolocation.watchPosition(
        (pos) => add([pos.coords.latitude, pos.coords.longitude]),
        () => {
          toast(
            "Location unavailable. Draw a practice plot by tapping the map.",
          );
          watch(false);
        },
        { enableHighAccuracy: true },
      );
      return () => navigator.geolocation.clearWatch(id);
    }
  }, [gps]);
  const save = () => {
    const valid = PlotInput.safeParse({
      name,
      polygon: points,
      crop,
      date,
      irrigation,
      soil,
    });
    if (!valid.success || sensitive.test(soil) || !area(points))
      return toast(
        "Use a plot nickname, date and at least three distinct corners.",
      );
    const id = crypto.randomUUID();
    patch({
      plots: [
        ...(d.plots || []),
        { ...valid.data, id, code: r.code, area: area(points) },
      ],
    });
    nav("/farm/plots/" + id);
  };
  return (
    <Page
      title="Map a plot"
      actions={<A to="/farm">Krishi Map</A>}
      sub="Tap at least three corners or record a boundary using GPS. The offline illustration is for practice, not a survey or land record. GPS coordinates stay on this device."
    >
      <div className="dual">
        <Group title={"Boundary · " + points.length + " points"}>
          <MapContainer
            center={r.center}
            zoom={16}
            style={{
              height: "340px",
              width: "100%",
              borderRadius: 14,
              zIndex: 0,
            }}
          >
            <ImageOverlay
              url="/field.webp"
              bounds={[
                [lat - 0.013, lng - 0.032],
                [lat + 0.013, lng + 0.032],
              ]}
            />
            <MapClicks add={add} points={points} />
            {points.length >= 3 ? (
              <Polygon
                positions={points}
                pathOptions={{ color: "#ffe26a", fillOpacity: 0.44 }}
              />
            ) : (
              <Polyline positions={points} color="white" />
            )}
            {points.map((p, i) => (
              <CircleMarker center={p} key={i} radius={4} color="white" />
            ))}
          </MapContainer>
          <div className="row">
            <button onClick={() => watch(!gps)}>
              <LocateFixed size={17} />
              {gps ? "Stop GPS" : "Walk with GPS"}
            </button>
            <button className="light" onClick={() => set(points.slice(0, -1))}>
              Undo
            </button>
            <button className="light" onClick={() => set([])}>
              Clear
            </button>
          </div>
          <small>
            {points.length > 2
              ? area(points).toFixed(3) + " ha · estimate"
              : "Tap the map to trace an edge."}
          </small>
        </Group>
        <Group title="Plot details">
          <Field label="Plot nickname" value={name} onChange={type} />
          <Field
            label="Crop"
            value={crop}
            onChange={select}
            options={available.map((c) => c.name)}
          />
          <Field label="Sowing date" value={date} onChange={when} type="date" />
          <Field
            label="Water source"
            options={["Rainfed", "Well", "Canal", "Drip", "Pond"]}
            value={irrigation}
            onChange={water}
          />
          <Field label="Soil note" value={soil} onChange={note} />
          <button onClick={save}>Save plot</button>
        </Group>
      </div>
    </Page>
  );
}
function Detail({ plot: p }) {
  const { patch, d, record, toast } = useApp(),
    [kind, select] = useState("Expense"),
    [amount, set] = useState(""),
    [note, edit] = useState("");
  if (!p)
    return (
      <Page title="Plot unavailable">
        <A to="/farm">Your plots</A>
      </Page>
    );
  const entries = d.diary?.filter((x) => x.id === p.id) || [],
    c = crops.find((x) => x.name === p.crop);
  return (
    <Page
      title={p.name}
      tag={p.crop + " · " + stage(p)}
      actions={<A to="/farm">Krishi Map</A>}
    >
      <div className="dual">
        <Group title="Crop calendar">
          <p>
            {p.area.toFixed(3)} ha · {p.irrigation} · {p.soil}
          </p>
          <small>Illustrative dates from sowing. Confirm locally.</small>
          {c.days.map((v, i) => (
            <div className="between wide listitem" key={v}>
              <b>{stages[i]}</b>
              {new Date(Date.parse(p.date) + v * 86400000)
                .toISOString()
                .slice(0, 10)}
            </div>
          ))}
          <p>{c.tip}</p>
          <A to="/farm?tab=Crop+watch">Crop watch</A>
        </Group>
        <Group title="Farm diary">
          <Field
            label="Entry"
            options={["Expense", "Input", "Yield"]}
            value={kind}
            onChange={select}
          />
          <Field
            label={kind === "Expense" ? "Amount in ₹" : "Quantity in kg"}
            type="number"
            value={amount}
            onChange={set}
          />
          <Field label="Device-only note" value={note} onChange={edit} />
          <button
            onClick={() => {
              if (!amount || +amount < 0 || sensitive.test(note))
                return toast("Check the amount and remove personal details.");
              patch({
                diary: [
                  ...(d.diary || []),
                  { id: p.id, kind, amount, note, date: dateStr() },
                ],
              });
              record("diary", { kind, amount: +amount });
              set("");
              edit("");
            }}
          >
            Save entry
          </button>
          <p>
            Season expenses ₹
            {entries
              .filter((e) => e.kind === "Expense")
              .reduce((s, e) => s + +e.amount, 0)}
          </p>
          {entries.map((e, i) => (
            <small key={i}>
              {e.date} · {e.kind} · {e.amount} · {e.note}
            </small>
          ))}
          <Hear
            text={
              entries.map((x) => x.kind + " " + x.amount).join(". ") ||
              "No entries yet"
            }
          />
        </Group>
      </div>
    </Page>
  );
}
function Watch() {
  const { toast, d, patch } = useApp(),
    [photo, show] = useState(null),
    [sym, set] = useState("Leaf spots"),
    [result, out] = useState(""),
    [description, describe] = useState(""),
    [busy, wait] = useState(false),
    [mm, rain] = useState("");
  const options = knowledge.slice(-6);
  async function analyze() {
    let details = "";
    wait(true);
    if (photo && d.ai && navigator.onLine) {
      try {
        const x = await post("farm/photo", {
          mimeType: photo.type,
          data: photo.url.split(",")[1],
        });
        if (x.observation?.clear) details = x.observation.description;
      } catch {}
    }
    describe(
      details ||
        "Using your selected observation. No automatic image assessment.",
    );
    out(options.find((k) => k.title === sym));
    wait(false);
  }
  return (
    <>
      <Group title="Crop & animal photo guide">
        <p>
          Choose a visible feature. Photos stay in memory. Optional online image
          review requires enabled AI consent and a configured service.
        </p>
        <input
          type="file"
          accept="image/jpeg,image/webp"
          aria-label="Choose photo"
          onChange={(e) => {
            const f = e.target.files[0];
            if (
              !f ||
              f.size > 2097152 ||
              !["image/jpeg", "image/webp"].includes(f.type)
            )
              return toast("Use a JPEG or WebP up to 2 MB.");
            const reader = new FileReader();
            reader.onload = () => show({ type: f.type, url: reader.result });
            reader.readAsDataURL(f);
          }}
        />
        {photo && <img alt="Field observation" src={photo.url} width="280" />}
        <Field
          label="Visible observation"
          options={options.map((x) => x.title)}
          value={sym}
          onChange={(v) => {
            set(v);
            out(null);
          }}
        />
        <button disabled={busy} onClick={analyze}>
          Review observation
        </button>
        {result && (
          <>
            <p>{description}</p>
            <p className="note">
              {result.body} Low confidence · Ask your local{" "}
              {sym === "Animal care" ? "veterinary" : "agriculture extension"}{" "}
              worker to inspect.
            </p>
            <a href={result.source_url} target="_blank" rel="noreferrer">
              {result.source_name} · Guide {result.id}
            </a>
            <Feedback type="farm" />
          </>
        )}
      </Group>
      <Group title="Rainfall log">
        <Field
          label="Rainfall in mm"
          type="number"
          value={mm}
          onChange={rain}
        />
        <button
          onClick={() => {
            if (mm !== "" && +mm >= 0) {
              patch({
                rain: [
                  ...(d.rain || []),
                  { date: dateStr(), mm, code: d.code },
                ],
              });
              rain("");
            }
          }}
        >
          Log reading
        </button>
        {d.rain
          ?.filter((x) => x.code === d.code)
          .map((x, i) => (
            <p key={i}>
              {x.date} · {x.mm} mm
            </p>
          ))}
      </Group>
    </>
  );
}
export default function Farm() {
  const { d, r, urgent } = useApp(),
    loc = useLocation(),
    parts = loc.pathname.split("/"),
    tab = new URLSearchParams(loc.search).get("tab"),
    plots = d.plots?.filter((p) => p.code === r.code) || [],
    [layer, set] = useState("Crop stage"),
    local = crops.filter((x) => x.terrain === d.terrain);
  if (parts[2] === "plots")
    return parts[3] === "new" ? (
      <Draw />
    ) : (
      <Detail plot={plots.find((p) => p.id === parts[3])} />
    );
  if (parts[2] === "market")
    return (
      <Page
        title="Market board"
        sub="Illustrative prices from 18 Dec 2026, not current quotes. Check today's mandi notice and the official support price before selling."
        actions={<A to="/farm">Krishi Map</A>}
      >
        <div className="cards">
          {market
            .filter((x) => x.code === r.code)
            .map((x) => (
              <Group key={x.name} title={x.name}>
                <p>
                  {x.place} · {x.date}
                </p>
                <h2>
                  ₹{x.price} / {x.unit}
                </h2>
                <A to="/mobility">Transport options</A>
              </Group>
            ))}
        </div>
        <p>
          Compare transport and storage costs with the risk of spoilage. Ask a
          market officer for current information.
        </p>
        <Schemes domain="farm" />
      </Page>
    );
  if (tab)
    return (
      <Page title={tab} actions={<A to="/farm">Krishi Map</A>}>
        {tab === "Crop watch" ? (
          <Watch />
        ) : (
          <>
            <Group title="Livestock">
              <p>
                Keep a local record of vaccination dates from the veterinary
                worker. Review stored fodder before the next season.
              </p>
            </Group>
            <Group title="Fisheries & forest">
              <p>
                Check local fishing closures with the fisheries office and
                collection windows with the forest committee before travel.
              </p>
              <A to="/services/17">Forest produce permit</A>
            </Group>
          </>
        )}
      </Page>
    );
  return (
    <main className="farmview">
      <div className="farmbar">
        <h1>Krishi Map</h1>
        <div className="row">
          {["Soil / water", "Crop stage"].map((x) => (
            <button
              className={layer === x ? "gold" : ""}
              key={x}
              onClick={() => set(x)}
            >
              {x}
            </button>
          ))}
        </div>
      </div>
      <div className="rail">
        {[
          ["/farm/plots/new", Plus, "Add plot"],
          ["/farm?tab=Crop+watch", Leaf, "Crop watch"],
          ["/farm?tab=Livelihoods", Tractor, "Livelihoods"],
          ["/farm/market", Store, "Markets"],
        ].map(([to, I, name]) => (
          <A to={to} key={name}>
            <I size={20} />
            {name}
          </A>
        ))}
      </div>
      <div className="farmcards">
        <Group title="Seasonal summary">
          <h2>{plots.reduce((n, p) => n + p.area, 0).toFixed(2)} ha</h2>
          <small>
            {plots.length} registered plots · {r.name}
          </small>
          <A to="/farm/plots/new" kind="gold">
            <Plus size={17} />
            Add plot
          </A>
        </Group>
        <Group title={layer}>
          {plots.length ? (
            plots.map((p) => (
              <A key={p.id} to={"/farm/plots/" + p.id}>
                {p.name} ·{" "}
                {layer === "Crop stage"
                  ? stage(p)
                  : p.irrigation + " " + p.soil}
              </A>
            ))
          ) : (
            <p>
              {layer === "Crop stage"
                ? local.map((c) => c.name).join(" · ")
                : "Record water sources and soil notes when adding a plot."}
            </p>
          )}
        </Group>
      </div>
      <div className="farmcards bottom">
        <Group title="Advisory notes">
          <p>
            {local[0].tip}{" "}
            {urgent
              ? "Review the " + urgent.event.toLowerCase() + " exercise."
              : ""}
          </p>
          <A to="/farm?tab=Crop+watch">Crop & photo guide</A>
        </Group>
        <Group title="Markets & diary">
          <p>
            {market
              .filter((x) => x.code === r.code)
              .map((x) => x.name)
              .join(" · ")}
          </p>
          <A to="/farm/market">View sample prices</A>
        </Group>
      </div>
      <small>
        Illustrative aerial view · open a plot to see its calendar and diary
      </small>
    </main>
  );
}
