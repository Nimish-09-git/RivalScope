import {
  sectors,
  goals,
  firms,
  validate,
  environment,
  previous,
  plan,
  step,
} from "./market.js";
export function command(text, base) {
  const numbers =
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(
      " ",
    );
  const s = text
    .toLowerCase()
    .replace(/[a-z]+/g, (w) =>
      numbers.includes(w) ? String(numbers.indexOf(w)) : w,
    );
  const c = structuredClone(base),
    seen = [];
  function field(k, re, mul = 1) {
    const v = s.match(re);
    if (v) {
      c[k] = Math.round(Number(v[1]) * mul);
      seen.push(k);
    }
  }
  field(
    "count",
    /(\d+)\s*(?:competing |autonomous |ai |indian |smartphone |electric |scooter |shoe )*(?:companies|firms|agents|players)/,
  );
  field("months", /(\d+)\s*months/);
  field("seed", /seed\s*(\d+)/);
  field("capital", /(\d+(?:\.\d+)?)\s*(?:lakh|lac)/, 1e5);
  field("capital", /(\d+(?:\.\d+)?)\s*(?:crore|cr\b)/, 1e7);
  const industry = /scooter|electric vehicle/.test(s)
    ? "Electric scooters"
    : /phone|mobile/.test(s)
      ? "Smartphones"
      : /shoes?|sneakers?|footwear/.test(s)
        ? "Running shoes"
        : null;
  if (industry) {
    c.sector = industry;
    seen.push("sector");
  }
  const mapping = {
    shortage: "Supply squeeze",
    "supply squeeze": "Supply squeeze",
    recession: "Recession",
    "festival rush": "Festival rush",
    diwali: "Festival rush",
    "demand surge": "Demand surge",
    "cost relief": "Cost relief",
  };
  const events = {};
  for (const m of s.matchAll(
    /(shortage|supply squeeze|recession|festival rush|diwali|demand surge|cost relief)\s*(?:(?:in|at|on|during)\s*)?(?:month|m)\s*(\d+)/g,
  )) {
    if (events[m[2]]) throw Error("Choose one event per month.");
    events[m[2]] = mapping[m[1]];
  }
  if (Object.keys(events).length) {
    c.events = events;
    seen.push("events");
  }
  if (!seen.length)
    throw Error(
      "Use an industry, number of firms, duration, budget or event month.",
    );
  if (!seen.includes("events")) c.events = {};
  return validate(c);
}
export function summarize(h, i) {
  const rows = h.map((r) => r.rows[i]),
    last = rows.at(-1);
  const total = (k) => rows.reduce((s, a) => s + a[k], 0);
  const margin = total("profit") / Math.max(1, total("revenue"));
  return {
    name: firms[i],
    profit: total("profit"),
    sales: total("sold"),
    revenue: total("revenue"),
    ads: total("ads"),
    waste: total("stock") - total("sold"),
    margin,
    cash: last.cash,
    share: last.share,
    losses: rows.filter((r) => r.profit < 0).length,
    source: [...new Set(rows.map((r) => r.source))].join(" + "),
  };
}
export function modelInput(c, h, i) {
  const market = environment(c, h.length + 1);
  const p = plan(c, h, market, i);
  const shift = (h.length + i) % p.options.length;
  const options = p.options.map((a, j) => ({ ...a, plannerRank: j + 1 }));
  return {
    ...p,
    options: options.slice(shift).concat(options.slice(0, shift)),
    company: firms[i],
    market,
    cash: previous(c, h)[i].cash,
    history: h.slice(-3).map((r) => {
      const { price, profit, stock, sold, share } = r.rows[i];
      return { price, profit, stock, sold, share };
    }),
  };
}
export function tournament(config, seeds = 20) {
  const runs = [];
  for (let n = 0; n < seeds; n++) {
    const cfg = { ...config, seed: 1 + ((config.seed + n - 1) % 99999) };
    runs.push(
      [null, 1, 0.9].map((f) => {
        const h = [];
        while (h.length < cfg.months) {
          const e = environment(cfg, h.length + 1),
            cash = previous(cfg, h)[0].cash;
          const ads = Math.min(cash, Math.round(e.scale * 0.035));
          const stock = Math.min(
            Math.floor((cash - ads) / e.cost),
            Math.round(sectors[cfg.sector][2] / cfg.count),
          );
          h.push(
            step(
              cfg,
              h,
              f
                ? {
                    0: {
                      price: Math.round(e.base * f),
                      ads,
                      stock,
                      source: "Baseline",
                    },
                  }
                : {},
            ),
          );
        }
        return h.at(-1).rows[0].cash - cfg.capital;
      }),
    );
  }
  return runs;
}
export function profiles(count) {
  return Array.from({ length: count }, (_, i) => ({
    goal: goals[i % 5],
    risk: 50,
    aggression: 50,
  }));
}
