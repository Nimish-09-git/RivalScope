import test from "node:test";
import assert from "node:assert/strict";
import {
  defaults as c,
  sectors,
  step,
  branch,
  plan,
  environment,
  previous,
  validate,
} from "./market.js";
import { choose } from "./server.js";
function run(cfg, n = cfg.months) {
  const h = [];
  while (h.length < n) h.push(step(cfg, h));
  return h;
}
test("same seed gives identical outcomes", () =>
  assert.deepEqual(run(c), run(c)));
test("shocks apply only to target conditions", () => {
  const alt = { ...c, events: {} };
  assert.ok(environment(c, 6).cost > environment(alt, 6).cost);
  assert.deepEqual(environment(c, 7), environment(alt, 7));
});
test("settlement conserves buyers and cash in all sectors", () => {
  for (const sector of Object.keys(sectors))
    for (const count of [5, 10]) {
      const cfg = { ...c, sector, count, months: 36, capital: 1000000 };
      const h = run(cfg);
      h.forEach((r, m) => {
        assert.ok(r.sold <= r.buyers);
        assert.ok(
          Math.abs(
            r.rows.reduce((s, x) => s + x.share, 0) - (r.sold ? 100 : 0),
          ) < 1e-6,
        );
        r.rows.forEach((x, i) => {
          const old = m ? h[m - 1].rows[i].cash : cfg.capital;
          assert.ok(
            x.stock * r.cost + x.ads <= old && x.cash >= 0 && x.sold <= x.stock,
          );
          assert.equal(
            x.cash,
            old + x.price * x.sold + x.recovery - r.cost * x.stock - x.ads,
          );
        });
      });
    }
});
test("no firm can see a simultaneous override", () => {
  const h = run(c, 3),
    a = step(c, h),
    b = step(c, h, { 0: { price: 70000 } });
  for (let j = 1; j < 5; j++)
    for (const k of ["price", "ads", "stock"])
      assert.equal(a.rows[j][k], b.rows[j][k]);
});
test("rival price memory affects estimates", () => {
  const h = run(c, 2),
    e = environment(c, 3),
    a = plan(c, h, e, 1);
  h[0].rows[0].price += 20000;
  assert.notEqual(plan(c, h, e, 1).avgPrice, a.avgPrice);
});
test("fork preserves history and uses the same external shocks", () => {
  const h = run(c),
    snapshot = structuredClone(h);
  const b = branch(c, h, 4, 0, 0.9);
  assert.deepEqual(h, snapshot);
  assert.deepEqual(b.slice(0, 3), h.slice(0, 3));
  assert.deepEqual(
    b.map((x) => x.buyers),
    h.map((x) => x.buyers),
  );
  assert.notEqual(b[3].rows[0].price, h[3].rows[0].price);
  assert.deepEqual(
    branch(c, h, 4, 0, 1).map((r) => r.profit),
    h.map((r) => r.profit),
  );
});
test("reject malformed scenarios and overspending", () => {
  assert.throws(() => validate({ ...c, count: 99 }));
  assert.throws(() => step(c, [], { 0: { stock: 999999 } }));
  assert.throws(() => step(c, [], { 0: { price: NaN } }));
  assert.throws(() => step(c, run(c)));
});
test("Ollama adapter accepts only a valid candidate index", async () => {
  const mock = (pick) => async () => ({
    ok: true,
    json: async () => ({ response: JSON.stringify({ pick, summary: "test" }) }),
  });
  const input = { options: [{}] };
  assert.equal((await choose(input, mock(0))).pick, 0);
  await assert.rejects(choose(input, mock(99)));
  await assert.rejects(choose(input, mock("0")));
});
