import {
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
const nav = ["Overview", "Agents", "Scenario lab", "History"];
let c = structuredClone(defaults),
  h = [],
  page = 0,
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
  $("run").textContent = finished() ? "New run" : "▶ Run";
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
  return [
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
    .join("");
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
        : mode === "Founder"
          ? "Set decision"
          : "▶ Run";
  $("next").disabled = busy || finished() || running || mode === "Founder";
  $("setup").disabled = busy;
  $("run").disabled = busy;
  $("content").innerHTML =
    (warning ? '<div class="notice">' + warning + "</div>" : "") +
    [overview, agents, lab, historyView][page]();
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
  const d = e.target.closest("button")?.dataset;
  if (!d) return;
  if (d.page !== undefined) {
    page = +d.page;
    render();
  }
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
    demo = false;
    $("modal").close();
    save();
    render();
  };
}
function setup() {
  dialog(
    "New simulation",
    '<form id="config"><p>Replace this run with a fresh market. Export first to keep your ledger.</p><label>Quick setup · supported phrases<input id="prompt" placeholder="5 firms, 12 months, 50 lakh, recession month 6"></label><button type="button" id="parse">Fill settings from text</button><small id="feedback"></small><label>Industry<select id="industry">' +
      opts(Object.keys(sectors), c.sector) +
      '</select></label><div class="row"><label>Companies<input type="number" id="count" min="5" max="10" required value="' +
      c.count +
      '"></label><label>Months<input type="number" id="months" min="3" max="36" required value="' +
      c.months +
      '"></label></div><div class="row"><label>Capital per firm (₹ lakh)<input required type="number" min="10" max="1000" id="money" value="' +
      c.capital / 100000 +
      '"></label><label>Seed<input required type="number" min="1" max="99999" id="seed" value="' +
      c.seed +
      '"></label></div><div class="row"><label>Scheduled event<select id="scheduled">' +
      opts(["None", ...Object.keys(shocks)], "Supply squeeze") +
      '</select></label><label>Month<input required type="number" min="1" max="36" id="when" value="' +
      Math.min(6, c.months) +
      '"></label></div><label>Control<select id="mode">' +
      opts(["Observer", "Founder", "Ollama"], mode) +
      '</select></label><p>Observer runs all firms. Founder puts you in charge of Voltis. Ollama lets a local model choose Voltis plans via the included server. Other firms always use their own planners.</p><p class="minus" id="error"></p><button class="primary">Start fresh</button></form>',
  );
  $("parse").onclick = () => {
    const s = $("prompt")
      .value.toLowerCase()
      .replace(/\bfive\b/g, "5")
      .replace(/\bsix\b/g, "6")
      .replace(/\btwelve\b/g, "12");
    let matched = [];
    for (const [id, re] of Object.entries({
      count: /(\d+)\s*(?:companies|firms)/,
      months: /(\d+)\s*months/,
      money: /(\d+)\s*lakh/,
      when: /month\s*(\d+)/,
      seed: /seed\s*(\d+)/,
    })) {
      const v = s.match(re);
      if (v) {
        $(id).value = v[1];
        matched.push(id);
      }
    }
    for (const [id, values] of [
      ["industry", Object.keys(sectors)],
      ["scheduled", Object.keys(shocks)],
    ]) {
      const v =
        values.find((x) => s.includes(x.toLowerCase().replace(/s$/, ""))) ||
        (id === "scheduled" && s.includes("shortage")
          ? "Supply squeeze"
          : id === "industry" && s.includes("scooter")
            ? "Electric scooters"
            : "");
      if (v) {
        $(id).value = v;
        matched.push(id);
      }
    }
    $("feedback").textContent =
      " Updated " + matched.length + " fields. Review all values.";
  };
  $("config").onsubmit = (e) => {
    e.preventDefault();
    const name = $("scheduled").value,
      m = +$("when").value;
    try {
      const conf = validate({
        count: +$("count").value,
        months: +$("months").value,
        seed: +$("seed").value,
        capital: +$("money").value * 1e5,
        sector: $("industry").value,
        events: name === "None" ? {} : { [m]: name },
      });
      if ($("mode").value === "Ollama" && location.protocol === "file:")
        throw Error("Open the project with npm start for Ollama mode.");
      c = conf;
      mode = $("mode").value;
      h = [];
      page = 0;
      warning = "";
      demo = false;
      fork = 1;
      firm = 0;
      $("modal").close();
      save();
      render();
    } catch (err) {
      $("error").textContent = err.message;
    }
  };
}
function founder() {
  const e = environment(c, h.length + 1),
    me = rows()[0],
    a = plan(c, h, e, 0).options[0];
  dialog(
    "Voltis · M" + e.m,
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
    source: "Founder",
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
    advance({ 0: a });
  };
}
async function advance(overrides = {}) {
  if (busy || finished()) return;
  warning = "";
  if (mode === "Ollama") {
    busy = true;
    render();
    const e = environment(c, h.length + 1),
      p = plan(c, h, e, 0);
    try {
      const r = await fetch("/decide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...p,
          market: e,
          history: h.slice(-3).map((r) => r.rows[0]),
        }),
        signal: AbortSignal.timeout(65000),
      });
      if (!r.ok) throw Error();
      const { pick, summary } = await r.json();
      if (!Number.isInteger(pick) || !p.options[pick]) throw Error();
      overrides[0] = { ...p.options[pick], source: "Ollama", summary };
    } catch {
      warning =
        "Local model unavailable or invalid. Voltis used the numerical planner this month. Check Ollama and the model name before retrying.";
      overrides[0] = { source: "Fallback" };
      running = false;
    }
    busy = false;
  }
  h.push(step(c, h, overrides));
  if (finished()) running = false;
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
  if (mode === "Founder") return founder();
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
    "<p>Run a fictional Indian market, or start in Founder mode and try to finish with the most cash. Orange timeline marks indicate market events. Click a month to branch from it.</p><h3>Observe → plan → act → adapt</h3><p>Each firm estimates rival prices from the last three months, adjusts demand using its own forecast error and evaluates 45 price and promotion combinations. Strategies reward volume, premium pricing, cash preservation, brand or a balance. The optional local LLM chooses among the top four for Voltis.</p><h3>What drives sales?</h3><p>Lower prices, brand memory and advertising attract buyers. Some visitors leave. Sales cannot exceed production. Surplus stock returns 75% of its cost. Market share uses units sold.</p><p>All assumptions are synthetic. The simulator omits debt, taxes, fixed costs and real consumer data. It teaches trade-offs and cannot forecast an actual business.</p>",
  );
render();
