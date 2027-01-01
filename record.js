import { defaults, step } from "./market.js";
import { modelInput } from "./research.js";
import { choose } from "./agent.js";
import { writeFileSync } from "node:fs";
const c = {
  ...defaults,
  events: { 2: "Supply squeeze", 4: "Recession" },
  months: 6,
};
const history = [];
for (let n = 1; n <= c.months; n++) {
  const p = modelInput(c, history, 0),
    r = await choose(p);
  console.log(n, r.model, r.pick, r.summary);
  history.push(
    step(c, history, { 0: { ...p.options[r.pick], ...r, source: "Ollama" } }),
  );
}
writeFileSync(
  "evidence.js",
  "export const evidence=" + JSON.stringify({ config: c, history }) + ";\n",
);
