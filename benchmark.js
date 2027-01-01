import { defaults, step, previous, environment, sectors } from "./market.js";
for (const sector of Object.keys(sectors)) {
  const results = [];
  for (let seed = 1; seed <= 30; seed++) {
    const c = { ...defaults, sector, seed };
    results.push(
      ["planner", "fixed", "discount"].map((policy) => {
        const h = [];
        while (h.length < c.months) {
          const e = environment(c, h.length + 1),
            cash = previous(c, h)[0].cash;
          const a = {
            price: Math.round(e.base * (policy === "discount" ? 0.9 : 1)),
            ads: Math.min(cash, Math.round(0.035 * e.scale)),
          };
          a.stock = Math.min(
            Math.floor((cash - a.ads) / e.cost),
            Math.round(sectors[sector][2] / c.count),
          );
          h.push(step(c, h, policy === "planner" ? {} : { 0: a }));
        }
        return h.at(-1).rows[0].cash - c.capital;
      }),
    );
  }
  console.log(
    sector,
    "mean annual profit INR: planner, fixed, discount",
    [0, 1, 2].map((i) =>
      Math.round(results.reduce((s, r) => s + r[i], 0) / results.length),
    ),
    "planner beats both",
    results.filter(([a, b, d]) => a > Math.max(b, d)).length,
    "/ 30",
  );
}
