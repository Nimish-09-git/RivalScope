import {
  goals,
  sectors,
  firms,
  shocks,
  defaults,
  environment,
  validate,
  previous,
  legal,
  plan,
  step,
  branch,
} from "./market.js";
import {
  command,
  profiles,
  summarize,
  tournament,
  modelInput,
} from "./research.js";
import { evidence } from "./evidence.js";
const $ = (id) => document.getElementById(id);
const palette = [
  "#adf78e",
  "#92a2ff",
  "#ffa864",
  "#56d8dc",
  "#f18fc7",
  "#d1ba69",
  "#9aebc5",
  "#de8aff",
  "#e75c75",
  "#86b5d6",
];
const cash = (n) =>
  (n < 0 ? "−" : "") + "₹" + Math.abs(n).toLocaleString("en-IN");
const fmt = (n) =>
  Math.abs(n) >= 1e5
    ? (n < 0 ? "−" : "") +
      "₹" +
      (Math.abs(n) / (Math.abs(n) >= 1e7 ? 1e7 : 1e5)).toFixed(2) +
      (Math.abs(n) >= 1e7 ? " Cr" : " L")
    : cash(n);
const pct = (n) => n.toFixed(1) + "%";
const dot = (i) => '<i class="dot" style="--c:' + palette[i] + '"></i>';
const opts = (list, val) =>
  list
    .map(
      (x) => "<option " + (x === val ? "selected" : "") + ">" + x + "</option>",
    )
    .join("");
const safe = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const signed = (n) =>
  '<span class="' +
  (n < 0 ? "minus" : "plus") +
  '">' +
  (n > 0 ? "+" : "") +
  fmt(n) +
  "</span>";
const nav = [
  "Overview",
  "Agents",
  "Scenario lab",
  "History",
  "Research",
  "Analytics",
  "Reports",
  "Command",
];
let archive = [],
  question = "",
  answer = "",
  insight = "",
  results = null;
try {
  archive = JSON.parse(localStorage.getItem("rs-runs") || "[]");
} catch {}
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
let c = structuredClone(defaults),
  h = [],
  page = location.hash === "#demo" ? 0 : 8,
  metric = "Revenue",
  running = false,
  busy = false,
  firm = 0,
  fork = 4,
  mode = "Observer",
  warning = "",
  demo = true;
const rows = () => previous(c, h),
  last = () => h.at(-1),
  finished = () => h.length >= c.months;
function save() {
  try {
    localStorage.setItem("rivalscope-1", JSON.stringify({ c, h, mode, demo }));
  } catch {}
}
try {
  const stored = JSON.parse(localStorage.getItem("rivalscope-1"));
  if (stored) {
    validate(stored.c);
    ({ c, h, mode, demo } = stored);
  } else throw Error();
} catch {
  for (let i = 0; i < 8; i++) h.push(step(c, h));
}
function dialog(title, html) {
  running = false;
  $("next").disabled =
    busy || finished() || ["Arena", "Founder", "Duel"].includes(mode);
  $("run").textContent = finished()
    ? "New run"
    : ["Founder", "Arena", "Duel"].includes(mode)
      ? "Set decision"
      : "▶ Run";
  $("modalTitle").textContent = title;
  $("body").innerHTML = html;
  $("modal").showModal();
}
$("close").onclick = () => $("modal").close();
function table(head, items) {
  return (
    '<div class="table"><table><thead><tr>' +
    head.map((k) => "<th>" + k + "</th>").join("") +
    "</tr></thead><tbody>" +
    items
      .map(
        (r) => "<tr>" + r.map((x) => "<td>" + x + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function spark(a, color) {
  if (a.length < 2) return "";
  const low = Math.min(...a),
    range = Math.max(...a) - low || 1;
  const coords = a
    .map((v, j) =>
      [(j * 88) / (a.length - 1), 31 - (27 * (v - low)) / range].join(","),
    )
    .join(" ");
  return (
    '<svg viewBox="0 0 90 36" class="spark"><polyline points="' +
    coords +
    '" fill="none" stroke="' +
    color +
    '" stroke-width="2"/></svg>'
  );
}
function trend(key) {
  const v = last()?.[key] || 0,
    prev = h.at(-2)?.[key];
  if (!prev) return "<small>Current month</small>";
  const diff = ((v - prev) / Math.abs(prev)) * 100;
  return (
    '<small class="' +
    (diff >= 0 ? "plus" : "minus") +
    '">' +
    (diff >= 0 ? "↗ " : "↘ ") +
    pct(Math.abs(diff)) +
    "</small> <small>MoM</small>"
  );
}
function chart(series, labels, unit, offset = 0) {
  const all = series.flat();
  if (!all.length) return "<p>Advance one month to plot results.</p>";
  const W = innerWidth < 600 ? 400 : 750,
    H = innerWidth < 600 ? 235 : 284,
    l = 76,
    r = W - 16,
    b = H - 29;
  const lo = Math.min(0, ...all),
    hi = Math.max(1, ...all),
    n = series[0].length;
  const x = (j) => l + ((r - l) * j) / Math.max(1, n - 1),
    y = (v) => b - ((v - lo) * (b - 18)) / (hi - lo);
  let svg =
    '<svg role="img" aria-label="Monthly performance by company" class="chart" viewBox="0 0 ' +
    W +
    " " +
    H +
    '">';
  for (let j = 0; j <= 4; j++) {
    const val = lo + ((hi - lo) * j) / 4;
    svg +=
      '<path d="M' +
      l +
      " " +
      y(val) +
      "H" +
      r +
      '" stroke="#313744" stroke-dasharray="4 5"/><text fill="#9ba6ba" font-size="12" y="' +
      (y(val) + 4) +
      '" x="0">' +
      unit(Math.round(val)) +
      "</text>";
  }
  for (let j = 0; j < n; j++)
    if (j % Math.ceil(n / (W < 500 ? 5 : 12)) === 0)
      svg +=
        '<text fill="#9ba6ba" font-size="12" text-anchor="middle" x="' +
        x(j) +
        '" y="' +
        (H - 4) +
        '">M' +
        (j + 1 + offset) +
        "</text>";
  series.forEach((a, i) => {
    const points = a.map((v, j) => x(j) + "," + y(v)).join(" ");
    svg +=
      '<polyline points="' +
      points +
      '" stroke-linejoin="round" stroke-width="2.6" fill="none" stroke="' +
      palette[i] +
      '"/>';
    a.forEach(
      (v, j) =>
        (svg +=
          '<circle cx="' +
          x(j) +
          '" cy="' +
          y(v) +
          '" r="' +
          (j === n - 1 ? 4.8 : 3) +
          '" fill="' +
          palette[i] +
          '" stroke="#10141b"><title>' +
          labels[i] +
          " · M" +
          (j + 1 + offset) +
          " · " +
          unit(v) +
          "</title></circle>"),
    );
  });
  return (
    svg +
    '</svg><div class="key">' +
    labels.map((v, i) => "<span>" + dot(i) + v + "</span>").join("") +
    "</div>"
  );
}
function plot() {
  const key = metric.toLowerCase();
  return chart(
    rows().map((_, i) => h.map((r) => r.rows[i][key])),
    firms.slice(0, c.count),
    key === "share" ? pct : fmt,
  );
}
function overview() {
  const a = last(),
    ranked = rows()
      .map((x, i) => ({ ...x, i }))
      .sort((x, y) => y.share - x.share);
  let pos = 0;
  const colors = ranked
    .map((t) => palette[t.i] + " " + pos + "% " + (pos += t.share) + "%")
    .join(",");
  const stats = [
    ["Market revenue", "revenue"],
    ["Units sold", "sold"],
    ["Net profit", "profit"],
    ["Avg. sale price", "price"],
  ];
  const best = ranked[0];
  const summary = a
    ? '<div class="stats">' +
      stats
        .map(
          ([name, key], i) =>
            '<article class="stat"><span class="muted">' +
            name +
            '</span><b class="big">' +
            (key === "sold" ? a[key].toLocaleString() : fmt(a[key])) +
            "</b>" +
            trend(key) +
            spark(
              h.map((r) => r[key]),
              palette[i],
            ) +
            "</article>",
        )
        .join("") +
      "</div>"
    : '<div class="notice">Every firm starts with ' +
      cash(c.capital) +
      ". Step forward one month or run the simulation.</div>";
  const market = a
    ? '<div class="ring" style="background:' +
      (a.sold ? "conic-gradient(" + colors + ")" : "#313744") +
      '"><div><span class="muted">' +
      (a.sold ? best.name : "No sales") +
      '</span><b class="big">' +
      pct(best.share) +
      "</b></div></div>" +
      ranked
        .map(
          (x) =>
            '<div class="rank" style="--c:' +
            palette[x.i] +
            '"><span>' +
            dot(x.i) +
            x.name +
            '</span><div class="track"><div style="width:' +
            x.share +
            '%"></div></div><b>' +
            pct(x.share) +
            "</b></div>",
        )
        .join("")
    : "<p>Shares are based on units sold.</p>";
  const next = finished() ? null : environment(c, h.length + 1);
  return (
    summary +
    '<div class="split"><article><div class="row"><h2>Company performance</h2><select aria-label="Chart metric" id="metric">' +
    opts(["Revenue", "Profit", "Cash", "Share"], metric) +
    '</select></div><div id="plot">' +
    plot() +
    '</div></article><article><div class="row"><h2>Market share</h2><span class="badge">By units</span></div>' +
    market +
    '</article></div><div class="split"><article><div class="row"><h2>Company standings</h2><small>Ranked by cash</small></div>' +
    table(
      ["Company", "Price", "Sold", "Profit", "Cash"],
      [...ranked]
        .sort((x, y) => y.cash - x.cash)
        .map((t) => [
          '<button class="link" data-firm="' +
            t.i +
            '">' +
            dot(t.i) +
            t.name +
            " ↗</button>",
          a ? cash(t.price) : "—",
          t.sold ?? "—",
          signed(t.profit),
          fmt(t.cash),
        ]),
    ) +
    '<hr><div class="row"><h3>' +
    (next ? "Next month · " + next.shock : "Simulation complete") +
    '</h3><button id="shock" ' +
    (next ? "" : "disabled") +
    ">Set event</button></div><p>" +
    (next
      ? next.buyers + " potential buyers · " + cash(next.cost) + " per unit"
      : winner()) +
    '</p></article><article><div class="row"><h2>Market briefing</h2><span class="badge">M' +
    h.length +
    '</span></div><div class="feed">' +
    brief() +
    "</div></article></div>"
  );
}
function winner() {
  return (
    "Highest cash balance · " +
    rows()
      .filter((a) => a.cash === Math.max(...rows().map((b) => b.cash)))
      .map((a) => a.name)
      .join(" and ")
  );
}
function brief() {
  if (!h.length) return "<p>Waiting for first decisions.</p>";
  const a = last(),
    top = [...a.rows].sort((x, y) => y.profit - x.profit)[0];
  const lead = [...a.rows].sort((x, y) => y.share - x.share)[0];
  const wasted = a.rows.reduce((n, t) => n + t.stock - t.sold, 0);
  return (
    (a.headline
      ? "<section>" +
        dot(3) +
        "<b>Model bulletin</b><p>" +
        safe(a.headline) +
        "</p></section>"
      : "") +
    [
      [
        a.sold ? lead.name + " leads on volume" : "No units sold",
        a.sold
          ? pct(lead.share) + " of sales at " + cash(lead.price) + " per unit."
          : "Try raising the starting capital.",
      ],
      [
        top.name + " · highest profit",
        fmt(top.profit) + " after production, promotion and stock recovery.",
      ],
      [
        a.shock + " · " + a.buyers + " buyers",
        wasted +
          " surplus units liquidated. " +
          (a.buyers - a.sold) +
          " visitors left without buying.",
      ],
    ]
      .map(
        ([k, v], i) =>
          "<section>" + dot(i) + "<b>" + k + "</b><p>" + v + "</p></section>",
      )
      .join("")
  );
}
function agents() {
  const e = finished() ? last() : environment(c, h.length + 1);
  return (
    '<div class="trio">' +
    rows()
      .map((a, i) => {
        const p = plan(c, finished() ? h.slice(0, -1) : h, e, i),
          b = p.options[0];
        return (
          '<article><div class="row"><h2>' +
          dot(i) +
          a.name +
          '</h2><span class="badge">' +
          p.goal +
          '</span></div><span class="big">' +
          fmt(a.cash) +
          "</span><p>" +
          (h.length
            ? "M" +
              h.length +
              " · " +
              a.source +
              " · " +
              a.sold +
              " sold from " +
              a.stock +
              " produced."
            : "Opening balance") +
          "</p><hr><b>Planner estimate · M" +
          e.m +
          "</b><p>Rival price " +
          cash(p.avgPrice) +
          " · demand adjustment ×" +
          p.bias.toFixed(2) +
          ".</p><p>Proposed " +
          b.stock +
          " units at " +
          cash(b.price) +
          " with " +
          fmt(b.ads) +
          ' promotion.</p><button class="wide" data-firm="' +
          i +
          '">Inspect decisions ↗</button></article>'
        );
      })
      .join("") +
    "</div>"
  );
}
function inspect(i) {
  dialog(
    firms[i] + " · decision log",
    h.length
      ? h
          .slice()
          .reverse()
          .map((r) => {
            const a = r.rows[i];
            return (
              "<h3>M" +
              r.m +
              " · " +
              a.source +
              " · " +
              a.goal +
              "</h3><p>" +
              r.shock +
              " · rival price estimate " +
              cash(a.avgPrice) +
              "<br>Price " +
              cash(a.price) +
              " · promotion " +
              cash(a.ads) +
              "<br>Produced " +
              a.stock +
              " · demand " +
              a.demand +
              " · sold " +
              a.sold +
              "<br>Revenue " +
              cash(a.revenue) +
              " · recovery " +
              cash(a.recovery) +
              "<br>Production " +
              cash(a.stock * r.cost) +
              " · profit " +
              signed(a.profit) +
              "</p>" +
              (a.summary ? "<p>" + safe(a.summary) + "</p>" : "") +
              "<hr>"
            );
          })
          .join("")
      : "<p>Step forward to record the first plan.</p>",
  );
}
function lab() {
  fork = Math.min(fork, Math.min(c.months, h.length + 1));
  firm = Math.min(firm, c.count - 1);
  const scenarios = [0.9, 1, 1.1].map((f) => branch(c, h, fork, firm, f));
  const labels = ["Cut 10%", "Planner", "Raise 10%"];
  const finals = scenarios.map((s) => s.at(-1).rows[firm]);
  const best = finals.findIndex(
    (x) => x.cash === Math.max(...finals.map((y) => y.cash)),
  );
  return (
    '<article><div class="row"><h2>Compare three pricing strategies</h2><div class="actions"><select aria-label="Firm" id="which">' +
    opts(firms.slice(0, c.count), firms[firm]) +
    '</select><select aria-label="Branch month" id="fork">' +
    opts(
      Array.from(
        { length: Math.min(c.months, h.length + 1) },
        (_, j) => "M" + (j + 1),
      ),
      "M" + fork,
    ) +
    "</select></div></div><p>From M" +
    fork +
    ", adjust " +
    firms[firm] +
    "’s planned price every month. All firms replan under identical market conditions. These experiments use the numerical planners only and leave your run unchanged.</p>" +
    chart(
      scenarios.map((s) => s.slice(fork - 1).map((r) => r.rows[firm].cash)),
      labels,
      fmt,
      fork - 1,
    ) +
    "<hr>" +
    table(
      [
        "Strategy",
        "Final cash",
        "vs planner",
        "Final share",
        "Units after fork",
      ],
      finals.map((a, j) => [
        dot(j) + labels[j],
        cash(a.cash),
        signed(a.cash - finals[1].cash),
        pct(a.share),
        scenarios[j].slice(fork - 1).reduce((s, r) => s + r.rows[firm].sold, 0),
      ]),
    ) +
    "<p>Highest ending cash in this scenario · " +
    labels[best] +
    ". A single simulated outcome cannot establish an optimal real-world price.</p></article>"
  );
}
function historyView() {
  return (
    "<article><h2>Monthly ledger</h2><p>Choose a month to compare alternative futures from its opening state.</p>" +
    table(
      ["Month", "Event", "Buyers", "Sold", "Unit cost", "Revenue", "Profit"],
      h
        .map((r) => [
          '<button class="link" data-month="' +
            r.m +
            '">M' +
            r.m +
            " ↗</button>",
          r.shock,
          r.buyers,
          r.sold,
          cash(r.cost),
          fmt(r.revenue),
          signed(r.profit),
        ])
        .reverse(),
    ) +
    "</article>"
  );
}
function render() {
  document.body.classList.toggle("landing", page === 8);
  $("full").textContent = document.fullscreenElement
    ? "Exit full screen"
    : "⛶ Full screen";
  $("ticker").textContent = h.length
    ? "M" +
      h.length +
      "   /   " +
      last().shock +
      "   •   " +
      last()
        .rows.map((a) => a.name + "  " + cash(a.price) + "  " + pct(a.share))
        .join("     •     ")
    : "New market   /   Decisions pending";

  $("nav").innerHTML = nav
    .map(
      (n, i) =>
        '<button data-page="' +
        i +
        '" class="' +
        (page === i ? "active" : "") +
        '">' +
        n +
        "</button>",
    )
    .join("");
  $("meta").textContent =
    (demo ? "Sample run · " : "") +
    mode +
    "  /  India  /  " +
    c.count +
    " firms  /  Seed " +
    c.seed;
  $("title").textContent = c.sector;
  $("clock").innerHTML =
    "<small>Month " +
    h.length +
    " of " +
    c.months +
    "</small>" +
    Array.from({ length: c.months }, (_, i) => {
      const event = environment(c, i + 1).shock;
      return (
        '<button data-month="' +
        (i + 1) +
        '" title="M' +
        (i + 1) +
        " · " +
        event +
        '" aria-label="Month ' +
        (i + 1) +
        " " +
        event +
        '" ' +
        (i > h.length ? "disabled" : "") +
        ' class="' +
        (event !== "Stable" ? "event" : i < h.length ? "done" : "") +
        '"></button>'
      );
    }).join("");
  $("run").textContent = busy
    ? "Planning…"
    : finished()
      ? "New run"
      : running
        ? "Ⅱ Pause"
        : ["Founder", "Arena", "Duel"].includes(mode)
          ? "Set decision"
          : "▶ Run";
  $("next").disabled =
    busy ||
    finished() ||
    running ||
    ["Founder", "Arena", "Duel"].includes(mode);
  $("setup").disabled = busy;
  $("run").disabled = busy;
  $("content").innerHTML =
    (warning ? '<div class="notice">' + warning + "</div>" : "") +
    [
      overview,
      agentPage,
      lab,
      ledger,
      research,
      analytics,
      report,
      commandCenter,
      landing,
    ][page]();
  if ($("metric"))
    $("metric").onchange = (e) => {
      metric = e.target.value;
      $("plot").innerHTML = plot();
    };
  if ($("which"))
    $("which").onchange = (e) => {
      firm = e.target.selectedIndex;
      render();
    };
  if ($("fork"))
    $("fork").onchange = (e) => {
      fork = e.target.selectedIndex + 1;
      render();
    };
  if ($("shock")) {
    $("shock").disabled = busy || finished();
    $("shock").onclick = changeShock;
  }
}
document.onclick = (e) => {
  const d = e.target.closest(
    "[data-action],[data-page],[data-month],[data-firm]",
  )?.dataset;
  if (!d) return;
  if (d.page !== undefined) {
    running = false;
    page = +d.page;
    window.scrollTo(0, 0);
    render();
  }
  if (d.action && !busy) act(d.action);
  if (d.firm !== undefined && !busy) inspect(+d.firm);
  if (d.month !== undefined && !busy) {
    running = false;
    fork = +d.month;
    page = 2;
    render();
  }
};
function changeShock() {
  const m = h.length + 1;
  dialog(
    "Market event · M" + m,
    '<p>Replace next month’s conditions for every company.</p><select id="event">' +
      opts(Object.keys(shocks), environment(c, m).shock) +
      '</select><p>Supply squeeze adds 25% to cost. Recession cuts demand by 38%. Festival rush adds 55% demand and 2% cost. Cost relief reduces cost by 17%. Demand surge adds 32% demand.</p><button class="primary wide" id="apply">Apply event</button>',
  );
  $("apply").onclick = () => {
    c.events[m] = $("event").value;
    results = null;
    demo = false;
    $("modal").close();
    save();
    render();
  };
}
function setup(initial) {
  if (busy) return;
  const base = initial?.sector
    ? initial
    : { ...c, events: {}, profiles: c.profiles || profiles(c.count) };
  dialog(
    "Configure simulation",
    `<form id="config">
 <p>Your current run will be archived in this browser.</p>
 <label>Industry<select id="industry">${opts(Object.keys(sectors), base.sector)}</select></label>
 <div class="row"><label>Companies<input id="count" type="number" min="5" max="10" value="${base.count}" required></label><label>Months<input id="months" type="number" min="3" max="36" value="${base.months}" required></label></div>
 <div class="row"><label>Capital per firm · ₹ lakh<input id="money" type="number" min="10" max="1000" step=".01" value="${base.capital / 1e5}" required></label><label>Seed<input id="seed" type="number" min="1" max="99999" value="${base.seed}" required></label></div>
 <label>Control<select id="mode">${opts(["Observer", "Founder", "Duel", "Arena", "Ollama"], mode)}</select></label><p id="explain"></p>
 <h3>Scheduled events</h3><div id="calendar"></div><button type="button" id="addEvent">+ Schedule event</button>
 <details><summary>Company goals, risk and aggression</summary><div id="profiles"></div></details>
 <p class="minus" id="error"></p><button class="primary">Start simulation</button></form>`,
  );
  const showMode = () => {
    $("explain").textContent = {
      Observer: "Watch all firms adapt automatically.",
      Duel: "Two people share this device. Voltis goes first, then Kairo. Both orders settle together. Closing the handoff cancels both orders.",
      Founder: "Set price, stock and promotion for Voltis each month.",
      Arena:
        "Run Voltis against a language model at Kairo and autonomous planners. Without the local server, Kairo uses a labelled fallback.",
      Ollama:
        "Voltis and Kairo each consult the local model. Requires npm start and Ollama for live decisions.",
    }[$("mode").value];
  };
  $("mode").onchange = showMode;
  showMode();
  function add(m = 1, name = "Recession") {
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML = `<label>Month<input type="number" min="1" max="36" required value="${m}"></label><label>Event<select>${opts(Object.keys(shocks), name)}</select></label><button type="button" aria-label="Remove event" style="width:38px">×</button>`;
    row.querySelector("button").onclick = () => row.remove();
    $("calendar").append(row);
  }
  Object.entries(base.events).forEach(([m, name]) => add(m, name));
  $("addEvent").onclick = () => add(Math.min(+$("months").value, 6));
  const prof = profiles(10).map((v, i) => base.profiles?.[i] || v);
  $("profiles").innerHTML = prof
    .map(
      (p, i) =>
        `<section><hr><b>${firms[i]}</b><select aria-label="Goal for ${firms[i]}">${opts(goals, p.goal)}</select><div class="row"><label>Risk<input type="range" value="${p.risk}"></label><label>Aggression<input type="range" value="${p.aggression}"></label></div></section>`,
    )
    .join("");
  $("count").oninput = () =>
    Array.from($("profiles").children).forEach(
      (r, i) => (r.hidden = i >= +$("count").value),
    );
  $("count").oninput();
  $("config").onsubmit = (ev) => {
    ev.preventDefault();
    try {
      const events = {};
      for (const item of $("calendar").children) {
        const m = +item.querySelector("input").value;
        if (events[m]) throw Error("Duplicate event month");
        events[m] = item.querySelector("select").value;
      }
      const count = +$("count").value;
      const strategies = Array.from($("profiles").children)
        .slice(0, count)
        .map((r) => ({
          goal: r.querySelector("select").value,
          risk: +r.querySelectorAll("input")[0].value,
          aggression: +r.querySelectorAll("input")[1].value,
        }));
      const conf = validate({
        sector: $("industry").value,
        months: +$("months").value,
        seed: +$("seed").value,
        count,
        capital: Math.round(+$("money").value * 1e5),
        profiles: strategies,
        events,
      });
      archiveRun();
      c = conf;
      h = [];
      mode = $("mode").value;
      running = false;
      demo = false;
      page = 0;
      fork = 1;
      firm = 0;
      warning = "";
      insight = "";
      answer = "";
      results = null;
      $("modal").close();
      save();
      render();
    } catch (err) {
      $("error").textContent = err.message;
    }
  };
}
function founder(player = 0, first = null) {
  const e = environment(c, h.length + 1),
    me = rows()[player],
    a = plan(c, h, e, player).options[0];
  dialog(
    firms[player] + " · M" + e.m,
    "<p>" +
      e.shock +
      " · " +
      e.buyers +
      " buyers · cost " +
      cash(e.cost) +
      " each · cash " +
      cash(me.cash) +
      '</p><form id="move"><label>Price per unit (₹)<input id="price" required type="number" min="' +
      Math.round(0.65 * e.base) +
      '" max="' +
      Math.round(1.6 * e.base) +
      '" value="' +
      a.price +
      '"></label><label>Production quantity<input id="stock" type="number" required min="0" value="' +
      a.stock +
      '"></label><label>Promotion (₹)<input id="ads" type="number" required min="0" value="' +
      a.ads +
      '"></label><p id="spend"></p><button class="primary" id="play">Submit decision</button></form>',
  );
  const read = () => ({
    price: +$("price").value,
    stock: +$("stock").value,
    ads: +$("ads").value,
    source: mode === "Duel" ? "Player " + (player + 1) : "Founder",
    expected: 0,
  });
  $("move").oninput = () => {
    const a = read();
    $("spend").textContent = "Upfront spend " + cash(a.stock * e.cost + a.ads);
    $("play").disabled = !legal(a, e, me.cash);
  };
  $("move").oninput();
  $("move").onsubmit = (ev) => {
    ev.preventDefault();
    const a = read();
    if (!legal(a, e, me.cash)) return;
    $("modal").close();
    if (mode === "Duel" && player === 0) {
      dialog(
        "Pass the device to Player 2",
        '<p>The first order is hidden. Kairo will now choose using the same starting conditions. Closing this window cancels both orders.</p><button class="primary wide" id="handoff">Ready for Kairo</button>',
      );
      $("handoff").onclick = () => {
        $("modal").close();
        founder(1, a);
      };
      return;
    }
    advance(player ? { 0: first, 1: a } : { 0: a });
  };
}
async function advance(overrides = {}) {
  if (busy || finished()) return;
  warning = "";
  if (["Ollama", "Arena"].includes(mode)) {
    busy = true;
    render();
    for (const i of mode === "Arena" ? [1] : [0, 1]) {
      const p = modelInput(c, h, i);
      try {
        if (!local) throw Error();
        const r = await fetch("/decide", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(p),
          signal: AbortSignal.timeout(95000),
        });
        if (!r.ok) throw Error();
        const result = await r.json();
        if (!Number.isInteger(result.pick) || !p.options[result.pick])
          throw Error();
        overrides[i] = {
          ...p.options[result.pick],
          source: "Ollama",
          pick: result.pick,
          summary: result.summary,
          model: result.model,
        };
      } catch {
        warning =
          "Model unavailable. Affected decisions are marked Fallback and excluded from live model claims. Run npm start with Ollama for live selection.";
        overrides[i] = { source: "Fallback" };
        running = false;
      }
    }
    busy = false;
  }
  insight = "";
  answer = "";
  const settled = step(c, h, overrides);
  if (settled.rows.some((x) => x.source === "Ollama")) {
    busy = true;
    render();
    try {
      const r = await fetch("/analyst", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: "Pick a headline topic",
          market: settled.shock,
          performance: settled.rows.map(
            ({ name, profit, sold, stock, ads }) => ({
              name,
              profit,
              sold,
              stock,
              ads,
            }),
          ),
        }),
      });
      if (!r.ok) throw Error();
      const { answer: topic } = await r.json();
      const facts = settled.rows.map((x) => ({
        name: x.name,
        Margin: x.profit,
        Promotion: x.ads,
        Inventory: x.stock - x.sold,
        Volume: x.sold,
      }));
      const winner = facts.sort((a, b) => b[topic] - a[topic])[0];
      settled.headline =
        winner.name +
        {
          Margin: " posts the highest profit at " + cash(winner.Margin),
          Promotion: " tops promotion spend at " + cash(winner.Promotion),
          Inventory: " records the most surplus units at " + winner.Inventory,
          Volume: " leads sales at " + winner.Volume + " units",
        }[topic] +
        ".";
    } catch {
      settled.headline = null;
    }
    busy = false;
  }
  h.push(settled);
  if (finished()) {
    running = false;
    archiveRun();
  }
  save();
  render();
}
let timer;
function loop() {
  clearTimeout(timer);
  if (running && !busy)
    advance().then(() => {
      if (running) timer = setTimeout(loop, 1300);
    });
}
$("run").onclick = () => {
  if (finished()) return setup();
  if (["Founder", "Arena", "Duel"].includes(mode)) return founder();
  running = !running;
  render();
  loop();
};
$("setup").onclick = setup;
$("next").onclick = () => advance();
$("export").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ config: c, mode, history: h }, null, 2)], {
      type: "application/json",
    }),
  );
  a.download = "RivalScope-" + c.seed + "-M" + h.length + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
};
$("method").onclick = () =>
  dialog(
    "How RivalScope works",
    "<p>Run a fictional Indian market, or start in Founder mode and try to finish with the most cash. Orange timeline marks indicate market events. Click a month to branch from it.</p><h3>Observe → plan → act → adapt</h3><p>Each firm estimates rival prices from the last three months, adjusts demand using its own forecast error and evaluates 45 price and promotion combinations. Strategies reward volume, premium pricing, cash preservation, brand or a balance. In Ollama mode, two firms each choose among up to four feasible plans via a local LLM. In Arena mode, only Kairo consults it.</p><h3>What drives sales?</h3><p>Lower prices, brand memory and advertising attract buyers. Some visitors leave. Sales cannot exceed production. Surplus stock returns 75% of its cost. Market share uses units sold.</p><p>All assumptions are synthetic. The simulator omits debt, taxes, fixed costs and real consumer data. It teaches trade-offs and cannot forecast an actual business.</p>",
  );
const action = (id, text, cls = "") =>
  '<button class="' + cls + '" data-action="' + id + '">' + text + "</button>";
const link = (id, text, cls = "") =>
  '<button class="' + cls + '" data-page="' + id + '">' + text + "</button>";
const total = (arr, k) => arr.reduce((s, a) => s + a[k], 0);
const summary = () => rows().map((_, i) => summarize(h, i));
function landing() {
  const sample = [];
  while (sample.length < 12) sample.push(step(defaults, sample));
  return `<section class="hero"><div><span class="eyebrow plus">INDIA &nbsp; / &nbsp; MULTI-AGENT SIMULATOR</span>
 <h1>One market.<br><em>Rival strategies.</em></h1><p>Take the lead at a fictional company. Set prices, weather a supply shock and replay the decision that changed your margins.</p>
 <div class="actions">${link(0, demo ? "Explore demo →" : "Resume market →", "primary")}${link(7, "Command centre")}</div></div>
 <article class="showcase"><div class="row"><span class="eyebrow">Electric scooters &nbsp; / &nbsp; 12 months</span><span class="badge">Sample</span></div>
 <div class="big">${fmt(total(sample, "revenue"))} <small>market sales</small></div>
 ${chart(
   [0, 1, 2].map((i) => sample.map((r) => r.rows[i].revenue)),
   firms.slice(0, 3),
   fmt,
 )}
 </article></section>
 <div class="trio">${[
   [
     "01",
     "Take control",
     "Run Voltis against adaptive rivals and aim for the highest closing cash balance.",
     "Start founder mode",
     "founder",
   ],
   [
     "02",
     "Replay a decision",
     "Compare three pricing policies under the same demand and cost shocks.",
     "Open scenario lab",
     "lab",
   ],
   [
     "03",
     "Challenge the planner",
     "Measure performance against fixed prices or inspect recorded model decisions.",
     "Open research",
     "research",
   ],
 ]
   .map(
     ([n, t, b, label, id]) =>
       `<article><span class="eyebrow plus">${n} /</span><h2>${t}</h2><p>${b}</p>${action(id, label + " ↗", "link")}</article>`,
   )
   .join("")}</div>
 <p>Fictional companies · Browser-local history · No account required</p>`;
}
function archiveRun() {
  if (!h.length) return;
  const item = structuredClone({ c, h, mode, demo });
  if (JSON.stringify(archive[0]) !== JSON.stringify(item))
    archive.unshift(item);
  archive = archive.slice(0, 6);
  try {
    localStorage.setItem("rs-runs", JSON.stringify(archive));
  } catch {
    warning = "Browser storage is full. Export your ledger.";
  }
}
function ledger() {
  return (
    historyView() +
    '<article><div class="row"><h2>Run comparison</h2>' +
    action("save", "Save snapshot") +
    "</div><p>Compare up to six recent snapshots stored in this browser. Results with different lengths or sectors have different scales.</p>" +
    table(
      ["Run", "Sector", "Seed", "Month", "Voltis cash", "Market profit", ""],
      [{ c, h, mode }, ...archive].map((x, i) => [
        i ? "#" + i : "Current",
        x.c.sector,
        x.c.seed,
        x.h.length,
        fmt(previous(x.c, x.h)[0].cash),
        fmt(total(x.h, "profit")),
        i ? action("restore" + (i - 1), "Open") : "",
      ]),
    ) +
    "</article>"
  );
}
function feed() {
  return (
    '<article class="feedpanel"><div class="row"><h2>Decision feed</h2><small>Latest first</small></div><div class="feed">' +
    (h.length
      ? h
          .slice(-3)
          .reverse()
          .map((r) =>
            r.rows
              .map((a, i) => {
                const before = h[r.m - 2]?.rows[i],
                  d = before ? a.price - before.price : 0;
                return `<section>${dot(i)}<b>M${r.m} · ${a.name}</b> <span class="badge">${a.source}</span><p>${d ? (d > 0 ? "Raised" : "Cut") : "Set"} price ${d ? "by " + cash(Math.abs(d)) + " " : ""}to ${cash(a.price)}. Sold ${a.sold} of ${a.stock}. Profit ${signed(a.profit)}. ${a.summary ? "Model focus · " + safe(a.summary) : "Goal · " + a.goal}</p></section>`;
              })
              .join(""),
          )
          .join("")
      : "<p>Run a month to see company actions.</p>") +
    "</div></article>"
  );
}
function agentPage() {
  return feed() + agents();
}
function decisionTable(stats) {
  return table(
    [
      "Company",
      "Controller",
      "Revenue",
      "Profit",
      "Margin",
      "Ending cash",
      "Units",
      "Loss months",
    ],
    stats.map((a) => [
      a.name,
      a.source,
      fmt(a.revenue),
      signed(a.profit),
      pct(a.margin * 100),
      fmt(a.cash),
      a.sales,
      a.losses,
    ]),
  );
}
function research() {
  const cards = `<div class="split"><article><div class="row"><h2>Matched market experiment</h2>${action("test", "Run 60 trials", "primary")}</div><p>Twenty seeds, three policies per seed. Voltis faces the same rival strategies and external conditions for ${c.months} months. Only its decision policy changes.</p>${
    results
      ? table(
          ["Voltis policy", "Mean profit", "Worst case", "Best outright"],
          ["Adaptive", "Fixed", "10% discount"].map((k, i) => [
            k,
            fmt(Math.round(results.reduce((s, v) => s + v[i], 0) / 20)),
            fmt(Math.min(...results.map((v) => v[i]))),
            results.filter((v) => v.every((n, j) => i === j || n < v[i]))
              .length + "/20",
          ]),
        ) +
        "<p>Ties count as no outright win. This experiment measures numerical policies only.</p>" +
        action("csv", "Download trials ↓")
      : "<p>Fixed policies use a reference price or a 10% discount, constant target output and a fixed ad budget, subject to cash.</p>"
  }</article>
 <article><h2>Human vs model vs planner</h2><p>Control Voltis in Arena. Kairo consults Ollama and the remaining companies plan numerically. A failed model call is labelled Fallback.</p>${action("arena", "Set up Arena →")}<p>${local ? "Start Ollama on this machine first." : "Live model calls require the local project. The public site uses planners."}</p></article></div>`;
  const trace = evidence
    ? '<article><div class="row"><h2>Recorded model run</h2><span class="badge">' +
      safe(evidence.history[0].rows[0].model) +
      "</span></div><p>Six electric scooter rounds recorded locally. Voltis selected a candidate via Ollama. All competitors used numerical planning. This is a saved trace, independent of your current simulation. Plan order rotates to expose position bias. Model labels can be inaccurate.</p>" +
      table(
        [
          "Month",
          "Shock",
          "Index",
          "Planner rank",
          "Model focus",
          "Price",
          "Profit",
        ],
        evidence.history.map((r) => [
          r.m,
          r.shock,
          r.rows[0].pick,
          r.rows[0].plannerRank,
          safe(r.rows[0].summary),
          cash(r.rows[0].price),
          signed(r.rows[0].profit),
        ]),
      ) +
      "</article>"
    : "";
  return (
    cards +
    (h.length
      ? "<article><h2>Active run · " +
        mode +
        "</h2><p>Controller labels include every method used by a firm. Mixed runs cannot isolate model performance.</p>" +
        decisionTable(summary()) +
        "</article>"
      : "") +
    trace
  );
}
function analytics() {
  if (!h.length) return "<p>Play the first month to unlock analytics.</p>";
  const stats = summary();
  return (
    "<article><h2>Operating performance</h2>" +
    decisionTable(stats) +
    '</article><div class="split"><article><h2>Buyers and fulfilment</h2>' +
    chart(
      [h.map((r) => r.buyers), h.map((r) => r.sold)],
      ["Visitors", "Units sold"],
      String,
    ) +
    "</article><article><h2>Promotions and overstock</h2>" +
    table(
      ["Firm", "Ad spend", "Surplus"],
      stats.map((a) => [a.name, fmt(a.ads), a.waste]),
    ) +
    "<p>Surplus units return 75% of production cost. Margin uses net profit divided by sales revenue.</p></article></div>"
  );
}
function analyze(topic = "Margin") {
  if (!h.length) return "Run a month first.";
  const stats = summary(),
    k = {
      Margin: "margin",
      Inventory: "waste",
      Promotion: "ads",
      Volume: "sales",
    }[topic];
  const best = stats.sort((a, b) => b[k] - a[k])[0];
  return {
    Margin:
      best.name +
      " led on cumulative margin at " +
      pct(best.margin * 100) +
      ". Compare its pricing against lower-margin competitors before reducing prices.",
    Inventory:
      best.name +
      " had the most excess inventory at " +
      best.waste +
      " units. Test smaller batches against demand spikes.",
    Promotion:
      best.name +
      " spent the most on promotion at " +
      fmt(best.ads) +
      ". Compare sales with an equal-price low-spend trial.",
    Volume:
      best.name +
      " sold the most units (" +
      best.sales +
      "). Its cumulative profit was " +
      fmt(best.profit) +
      ". Check whether volume compensated for the price.",
  }[topic];
}
function report() {
  if (!h.length) return "<p>Run a month before creating a report.</p>";
  const stats = summary(),
    worst = [...h].sort((a, b) => a.profit - b.profit)[0];
  return `<article id="report"><div class="row"><h2>RivalScope · Market intelligence</h2><div class="actions noPrint">${action("interpret", "Model commentary")}${action("print", "Print / Save PDF", "primary")}</div></div>
 <p>${c.sector} · Seed ${c.seed} · ${mode} · M1–M${h.length} · Opening cash ${cash(c.capital)} each</p>
 <h3>Executive summary</h3><p>${winner()}. Market revenue reached ${cash(total(h, "revenue"))} with ${cash(total(h, "profit"))} in net profit. M${worst.m} had the lowest profit at ${fmt(worst.profit)} during ${worst.shock.toLowerCase()} conditions.</p>
 ${decisionTable(stats)}<h3>Closing cash by month</h3>${chart(
   rows().map((_, i) => h.map((r) => r.rows[i].cash)),
   firms.slice(0, c.count),
   fmt,
 )}
 <h3>Strategy review</h3><p>${analyze()} ${analyze("Inventory")}</p>
 <p>${stats.map((a, i) => a.name + " · " + last().rows[i].goal + " · " + a.losses + " loss months").join(" | ")}</p>
 ${insight ? "<p>" + safe(insight) + "</p>" : ""}
 <h3>Limits</h3><p>Simulated Indian market. Fixed response coefficients, no debt, tax, repeat purchases or fixed overhead. Results are scenario-specific. Model classifications are separate from numerical settlement.</p></article>`;
}
function commandCenter() {
  return `<div class="split"><article><span class="eyebrow plus">01 / DESIGN</span><h2>Describe your market</h2><p>Specify a supported sector, firms, months, capital and dated shocks. Review parsed settings before launching.</p><textarea id="prompt" rows="5">Simulate five competing Indian smartphone companies with ₹1 crore each for 24 months. Introduce a recession in month eight and a supply shortage in month twelve.</textarea><p id="err" class="minus"></p>${action("parse", "Review simulation →", "primary")}<hr><p>Supported sectors · Electric scooters, smartphones and running shoes. The parser recognizes specific phrases. Unspecified values use defaults. Unknown words may be ignored.</p></article>
 <article><span class="eyebrow plus">02 / INVESTIGATE</span><h2>Ask about this run</h2><p>Ask about profit, sales, cash, inventory, share or a marketing increase.</p><textarea rows="3" id="question">${safe(question || "How did Voltis market share change?")}</textarea>${action("ask", "Analyze ledger")}<p id="answer">${safe(answer)}</p></article></div>`;
}
function ask() {
  if (!h.length) return "Play a month first.";
  const q = question.toLowerCase(),
    i = Math.max(
      0,
      firms.slice(0, c.count).findIndex((n) => q.includes(n.toLowerCase())),
    ),
    a = rows()[i],
    b = h.at(-2)?.rows[i];
  if (/marketing|promotion|ads/.test(q) && q.includes("%")) {
    const m = q.match(/(\d+)\s*%/);
    if (!m) return "Specify the percent.";
    const ads = Math.round(
      a.ads * (1 + ((q.match(/cut|reduc|less/) ? -1 : 1) * Number(m[1])) / 100),
    );
    if (!legal({ ...a, ads }, last(), a.cash - a.profit))
      return "This change exceeds the budget or gives negative spend.";
    const moves = Object.fromEntries(
      rows().map((x, j) => [j, { ...x, ads: j === i ? ads : x.ads }]),
    );
    const alt = step(c, h.slice(0, -1), moves).rows[i];
    return (
      "M" +
      h.length +
      " replay, holding rivals fixed. " +
      a.name +
      " would spend " +
      cash(ads) +
      " and earn " +
      cash(alt.profit) +
      " compared with " +
      cash(a.profit) +
      "."
    );
  }
  if (/share|why/.test(q))
    return b
      ? a.name +
          " share moved from " +
          pct(b.share) +
          " to " +
          pct(a.share) +
          ". Its sales moved from " +
          b.sold +
          " to " +
          a.sold +
          " while total sales moved from " +
          h.at(-2).sold +
          " to " +
          last().sold +
          ". Price moved from " +
          cash(b.price) +
          " to " +
          cash(a.price) +
          ". Use the scenario lab to test causation."
      : "Two months are required.";
  if (/profit|winning/.test(q))
    return (
      winner() +
      ". With equal starting cash, the cash leader also has the highest cumulative profit of " +
      fmt(Math.max(...summary().map((x) => x.profit))) +
      "."
    );
  if (/cash|run out/.test(q)) {
    const t = [...rows()].sort((a, b) => a.cash - b.cash)[0];
    return (
      t.name +
      " has the lowest cash at " +
      cash(t.cash) +
      ". This alone cannot predict insolvency."
    );
  }
  if (/sales|volume/.test(q)) return analyze("Volume");
  if (/inventory|stock/.test(q)) return analyze("Inventory");
  if (/promotion|marketing/.test(q)) return analyze("Promotion");
  return "Try “Which company made the most profit?” or “Increase Flux marketing by 20%”.";
}
async function act(id) {
  if (id === "parse") {
    try {
      setup(command($("prompt").value, defaults));
    } catch (e) {
      $("err").textContent = e.message;
    }
    return;
  }
  if (id === "ask") {
    question = $("question").value;
    answer = ask();
    $("answer").textContent = answer;
    return;
  }
  if (id === "print") {
    running = false;
    render();
    window.print();
    return;
  }
  if (id === "interpret") {
    running = false;
    busy = true;
    insight = "Selecting review topic…";
    render();
    try {
      if (!local) throw Error();
      const res = await fetch("/analyst", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: "Select the most important topic to investigate",
          performance: summary(),
        }),
      });
      if (!res.ok) throw Error();
      const out = await res.json();
      insight =
        out.model + " selected " + out.answer + ". " + analyze(out.answer);
    } catch {
      insight =
        "Live Ollama unavailable. Numerical review · " + analyze("Promotion");
    }
    busy = false;
  }
  if (id === "save") {
    archiveRun();
    warning = "Snapshot saved for this browser session.";
  }
  if (id.startsWith("restore")) {
    const saved = structuredClone(archive[+id.slice(7)]);
    archiveRun();
    ({ c, h, mode, demo } = saved);
    results = null;
    page = 0;
    insight = "";
    warning = "";
    answer = "";
    save();
  }
  if (id === "test") {
    results = tournament(c);
  }
  if (id === "csv") {
    const csv = [
      "seed,adaptive,fixed,discount",
      ...results.map((v, i) =>
        [1 + ((c.seed + i - 1) % 99999), ...v].join(","),
      ),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "policies.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  if (id === "arena" || id === "founder") {
    setup();
    $("mode").value = id === "arena" ? "Arena" : "Founder";
    $("mode").onchange();
    return;
  }
  if (id === "lab") page = 2;
  if (id === "research") page = 4;
  running = false;
  render();
}
$("full").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    warning = "Full screen unavailable here. Open in your browser.";
    render();
  }
};
document.onfullscreenchange = render;
$("menu").onclick = () => document.body.classList.toggle("collapsed");
render();
