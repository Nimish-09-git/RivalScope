export const sectors = {
  "Electric scooters": [95000, 68000, 275],
  Smartphones: [22000, 14900, 1140],
  "Running shoes": [3200, 1670, 6200],
};
export const firms = [
  "Voltis",
  "Kairo",
  "Aster",
  "Orbit",
  "Flux",
  "Prism",
  "Axon",
  "Lumen",
  "Dune",
  "Pilot",
];
export const goals = ["Balanced", "Volume", "Premium", "Defensive", "Brand"];
export const shocks = {
  Stable: [1, 1],
  "Supply squeeze": [0.98, 1.25],
  Recession: [0.62, 1],
  "Festival rush": [1.55, 1.02],
  "Cost relief": [1, 0.83],
  "Demand surge": [1.32, 1],
};
export const defaults = {
  sector: "Electric scooters",
  months: 12,
  count: 5,
  capital: 5000000,
  seed: 42,
  events: { 4: "Festival rush", 6: "Supply squeeze", 10: "Recession" },
};
export function validate(c) {
  if (
    !Object.hasOwn(sectors, c.sector) ||
    !Number.isInteger(c.count) ||
    c.count < 5 ||
    c.count > 10 ||
    !Number.isInteger(c.months) ||
    c.months < 3 ||
    c.months > 36 ||
    !Number.isInteger(c.capital) ||
    c.capital < 1000000 ||
    c.capital > 100000000 ||
    !Number.isInteger(c.seed) ||
    c.seed < 1 ||
    c.seed > 99999
  )
    throw Error("Check scenario settings");
  if (
    c.profiles &&
    (c.profiles.length !== c.count ||
      c.profiles.some(
        (p) =>
          !goals.includes(p.goal) ||
          [p.risk, p.aggression].some(
            (v) => !Number.isInteger(v) || v < 0 || v > 100,
          ),
      ))
  )
    throw Error("Invalid strategy");
  for (const [m, name] of Object.entries(c.events))
    if (
      !Object.hasOwn(shocks, name) ||
      !Number.isInteger(+m) ||
      m < 1 ||
      m > c.months
    )
      throw Error("Check event month");
  return c;
}
function random(seed) {
  let x = seed | 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) | 0;
    return (x >>> 0) / 4294967296;
  };
}
export function environment(c, m) {
  const [base, unit, traffic] = sectors[c.sector],
    rnd = random(c.seed * 997 + m * 79313);
  const eventRoll = rnd();
  const shock = c.events[m] || (eventRoll < 0.12 ? "Demand surge" : "Stable");
  const [d, k] = shocks[shock];
  return {
    m,
    base,
    shock,
    cost: Math.round(unit * k * (0.96 + 0.08 * rnd())),
    buyers: Math.round(((traffic * c.count) / 5) * d * (0.86 + 0.28 * rnd())),
    scale: Math.round((base * traffic) / 5),
  };
}
const sum = (a) => a.reduce((s, n) => s + n, 0);
function strength(a, e) {
  return a.stock > 0
    ? Math.exp(-4.6 * (a.price / e.base - 1) + a.brand) *
        (1 + Math.sqrt(a.ads / e.scale) * 1.8)
    : 0;
}
export function previous(c, h) {
  return (
    h.at(-1)?.rows ||
    firms.slice(0, c.count).map((name, i) => ({
      name,
      cash: c.capital,
      brand: 0,
      price: sectors[c.sector][0],
      stock: 1,
      ads: 0,
      share: 100 / c.count,
      profit: 0,
    }))
  );
}
export function legal(a, e, cash) {
  return (
    [a.price, a.ads, a.stock].every(Number.isSafeInteger) &&
    a.price >= Math.round(0.65 * e.base) &&
    a.price <= 1.6 * e.base &&
    a.ads >= 0 &&
    a.stock >= 0 &&
    a.stock * e.cost + a.ads <= cash
  );
}
export function settle(c, h, e, moves) {
  const before = previous(c, h);
  if (
    moves.length !== c.count ||
    moves.some((a, i) => !legal(a, e, before[i].cash))
  )
    throw Error("Decision exceeds cash or price limits");
  const weights = moves.map((a, i) =>
    strength({ ...a, brand: before[i].brand }, e),
  );
  const denom = sum(weights) + 0.85;
  const rows = moves.map((a, i) => {
    const b = before[i],
      demand = Math.floor((e.buyers * weights[i]) / denom),
      sold = Math.min(a.stock, demand);
    const revenue = sold * a.price,
      spend = a.stock * e.cost + a.ads;
    const recovery = Math.floor((a.stock - sold) * e.cost * 0.75),
      profit = revenue + recovery - spend;
    const brand = Math.min(
      0.65,
      0.72 * b.brand +
        0.42 * Math.sqrt(a.ads / e.scale) +
        0.04 * (sold > 0 && sold === demand ? 1 : 0),
    );
    return {
      ...a,
      name: b.name,
      brand,
      demand,
      sold,
      revenue,
      recovery,
      profit,
      cash: b.cash + profit,
    };
  });
  const sold = sum(rows.map((a) => a.sold)),
    revenue = sum(rows.map((a) => a.revenue)),
    profit = sum(rows.map((a) => a.profit));
  rows.forEach((a) => (a.share = sold ? (100 * a.sold) / sold : 0));
  return {
    ...e,
    rows,
    sold,
    revenue,
    profit,
    price: sold ? Math.round(revenue / sold) : 0,
  };
}
// Each firm sees published outcomes only. No current decisions enter another firm's plan.
export function plan(c, h, e, i) {
  const old = previous(c, h),
    me = old[i],
    profile = c.profiles?.[i] || {
      risk: 50,
      aggression: 50,
      goal: goals[i % 5],
    },
    goal = profile.goal,
    memory = h.slice(-3);
  const rivals = old
    .map((a, j) => ({
      ...a,
      price: memory.length
        ? Math.round(sum(memory.map((x) => x.rows[j].price)) / memory.length)
        : e.base,
    }))
    .filter((_, j) => i !== j);
  const rivalPower = 0.85 + sum(rivals.map((a) => strength(a, e)));
  const avgPrice = Math.round(sum(rivals.map((x) => x.price)) / rivals.length);
  const bias =
    me.sold == null
      ? 1
      : Math.max(
          0.8,
          Math.min(1.2, me.demand / Math.max(1, me.expected || me.demand)),
        );
  const candidates = [];
  for (const multiplier of [0.82, 0.9, 0.96, 1, 1.06, 1.12, 1.2, 1.3, 1.42]) {
    const price = Math.round(multiplier * e.base);
    for (const pct of [0, 0.01, 0.035, 0.075, 0.13]) {
      const ads = Math.round(e.scale * pct);
      const weight = strength({ stock: 1, brand: me.brand, price, ads }, e);
      const expected = Math.floor(
        (bias * e.buyers * weight) / (weight + rivalPower),
      );
      const stock = Math.min(
        Math.floor((me.cash - ads) / e.cost),
        Math.round(
          expected *
            (0.8 + 0.004 * profile.risk) *
            (goal === "Defensive" ? 0.8 : goal === "Volume" ? 1.08 : 0.98),
        ),
      );
      if (stock < 1) continue;
      const units = Math.min(stock, expected);
      const projected =
        units * (price - e.cost) -
        ads -
        Math.ceil((stock - units) * e.cost * 0.25);
      const score =
        projected +
        (profile.aggression - 50) * 0.004 * units * e.base +
        {
          Balanced: 0.04 * units * e.base,
          Volume: 0.22 * units * e.base,
          Premium: 0.4 * units * (price - e.base),
          Defensive: -0.07 * stock * e.cost,
          Brand: 0.85 * ads,
        }[goal];
      candidates.push({
        price,
        ads,
        stock,
        expected,
        projected,
        score: Math.round(score),
      });
    }
  }
  candidates.push({
    price: e.base,
    ads: 0,
    stock: 0,
    expected: 0,
    projected: 0,
    score: 0,
  });
  candidates.sort((a, b) => b.score - a.score);
  return { goal, avgPrice, bias, options: candidates.slice(0, 4) };
}
export function step(c, h, overrides = {}) {
  validate(c);
  if (h.length >= c.months) throw Error("Simulation complete");
  const e = environment(c, h.length + 1);
  return settle(
    c,
    h,
    e,
    previous(c, h).map((_, i) => {
      const { goal, avgPrice, bias, options } = plan(c, h, e, i);
      return {
        goal,
        avgPrice,
        bias,
        source: "Planner",
        ...options[0],
        ...overrides[i],
      };
    }),
  );
}
export function branch(c, h, month, i, factor) {
  const out = h.slice(0, month - 1);
  while (out.length < c.months) {
    const e = environment(c, out.length + 1);
    const a = plan(c, out, e, i).options[0];
    const price = Math.max(
      Math.round(e.base * 0.65),
      Math.min(Math.round(e.base * 1.6), Math.round(a.price * factor)),
    );
    out.push(step(c, out, { [i]: { ...a, price, source: "Experiment" } }));
  }
  return out;
}
