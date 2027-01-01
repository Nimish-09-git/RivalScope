# RivalScope

**A multi-agent strategy lab for simulated Indian markets.** Run five to ten competing firms, take over one business, then replay a pricing decision while the other companies adapt.

![Runtime](https://img.shields.io/badge/Node.js-22%2B-97d983) ![Dependencies](https://img.shields.io/badge/runtime_dependencies-0-89a5fc) ![Markets](https://img.shields.io/badge/markets-3-f3a55b)

## Try it locally

With Node.js 22 or newer, open a terminal and run

```sh
git clone https://github.com/Nimish-09-git/RivalScope.git
cd RivalScope
npm start
```

Open [127.0.0.1:4173](http://127.0.0.1:4173). No packages or API keys required. Run `npm run build` for a portable offline copy in `dist/RivalScope.html`. The server is required only for local model calls or serving the modular source.

### A 60-second experiment

1. The initial sample opens at month 8 of an electric scooter market. Switch the chart from Revenue to Profit. Inspect the supply squeeze in month 6.
2. Select **Scenario lab**, choose Voltis and M6. Compare the ending cash under a 10% price cut, the planner price and a 10% increase. All three trajectories use the same external conditions.
3. Open **Agents** and inspect Kairo's sales and spending. Does its volume objective lead to more cash?
4. Start a new **Founder** simulation to run Voltis. Set a market event, submit your price, output and promotion, and compete on ending cash. Export the ledger before replacing a run.

## How agents work

```mermaid
flowchart TD
  A[Seed and scheduled shocks] --> B[Market conditions]
  B --> C[Independent planners]
  H[Previous public results] --> C
  C --> D[Rank feasible plans]
  D --> E[Planner, founder or local model]
  E --> F[Simultaneous settlement]
  F --> H
  H --> G[Dashboard and branch experiments]
```

- **Memory** uses up to three months of rival pricing and an adjustment from the firm's own forecast error. The latest run persists in browser storage when available.
- **Planning** searches nine price levels and five advertising budgets plus an idle action. Firms pursue balanced growth, sales volume, premium positioning, cash preservation or brand investment. Profiles repeat beyond five companies.
- **Settlement** allocates buyers according to brand strength, relative price and promotion. Some buyers leave. Sales are capped by production, and surplus returns 75% of cost. Cash changes by sales plus recovery minus production and promotion. No firm sees a rival's same-month move.
- **Counterfactuals** preserve the run before the selected month. They adjust the chosen firm's planned price every subsequent month within price limits. Every firm replans. Branches use numerical planners even if the original run used a human or model.
- **Quick setup** recognizes specific phrases such as “7 firms, 14 months, 40 lakh, recession month 7”. Review parsed fields before starting.

### Optional Ollama mode

With Ollama installed and running locally, run `ollama pull llama3.2:3b` and select Ollama in New simulation. Set the OLLAMA_MODEL environment variable before starting Node to use another installed model. The adapter calls the loopback generate endpoint. Voltis delegates selection among up to four vetted plans to the model. The engine validates the index, logs the summary and retains control of accounting. Invalid or unavailable responses trigger a visible planner fallback and pause autoplay. Other companies remain autonomous numerical planners. The tests use a mock response.

## Evaluation

Run `npm test` and `npm run benchmark`. The benchmark runs 270 twelve-month simulations across three sectors and 30 matched seeds. Each policy controls Voltis, with four adapting rivals. Both baselines produce a fixed quantity subject to affordability and spend 3.5% of the promotion scale. The discount policy charges 90% of the reference price.

| Market | Planner mean profit | Fixed price | Discount | Planner beats both |
| --- | ---: | ---: | ---: | ---: |
| Electric scooters | ₹90,06,807 | ₹85,41,617 | ₹74,07,050 | 25/30 |
| Smartphones | ₹91,01,526 | ₹88,33,097 | ₹89,23,407 | 15/30 |
| Running shoes | ₹94,50,585 | ₹62,78,134 | ₹96,50,010 | 8/30 |

The discount policy wins on average for shoes. This model gives shoes wider unit margins, which leaves more room for discounting. The experiment changes pricing, inventory and promotion together, so it cannot isolate a single cause. The benchmark does not evaluate LLM quality.

## Limits

All data, companies, shocks and coefficients are synthetic. India is represented through currency, scenarios and assumptions. This is an educational experiment without empirical calibration. It omits fixed expenses, taxes, debt and repeat purchases. There is no real-money trading or business forecasting. The local server is designed for a single user.

## Project map

| File | Responsibility |
| --- | --- |
| market.js | Seeded conditions, policies, accounting and timeline forks |
| ui.js, style.css, index.html | Dashboard, controls, charts and browser persistence |
| server.js | Local static server and optional Ollama adapter |
| market.test.js | Reproducibility, conservation, boundaries and adapter tests |
| benchmark.js | Matched-seed policy evaluation |
| build.js | Standalone HTML packaging |

Built by Nimish Deshmukh.
