# RivalScope engineering and interview guide

## Walkthrough

Open the command centre and try “five smartphone companies, ₹1 crore each for 24 months, recession in month eight and supply shortage in month twelve”. Review the parsed settings. Phrases outside the supported grammar may be ignored. Set goals, risk and aggression in the expandable company controls. Risk adjusts the fraction of projected demand produced. Aggression changes the utility assigned to each unit sold.

**Duel** lets two people share one device. Player one submits a hidden Voltis order. Hand the device to player two for Kairo. Closing either dialog discards both pending orders. This is a casual local game with no adversarial privacy guarantees.

**Observer** runs all companies. **Founder** lets you run Voltis. **Arena** mixes one human, one LLM and numerical planners. **Ollama** dispatches two distinct model decisions. Only the local server can contact Ollama. Examine the controller column before comparing mixed runs. Browser storage holds the active ledger and up to six previous snapshots. Export JSON to keep the full ledger. Reports use the browser print dialog to save a PDF.

![Pricing alternatives](scenario.png)

## Interview questions

**Why an agent?** A competitor must repeatedly observe prices, forecast demand, choose an affordable action and update its next forecast from the resulting sales. Each has a distinct objective. A one-shot text response cannot perform that loop.

**Why separate the LLM and settlement?** The model ranks alternatives via a constrained selection. Market rules calculate all financial outputs. The optional analyst classifies a topic, and the report derives the supporting figures from the ledger. Model intent labels are unverified.

**How do you calculate demand?** Attraction is exp(−4.6 × (price/reference − 1) + brand) × (1 + 1.8 × √(promotion/scale)). Zero stock means zero attraction. Buyers are allocated proportionally with an outside option weighted 0.85. Round down, cap by production, and do not reallocate shortages.

**Where does cash go?** Profit equals price × units sold plus 75% of the cost of surplus inventory, rounded down, minus production cost and promotion. Spending cannot exceed opening cash. Revenue excludes liquidated stock.

**What counts as memory?** The last three prices estimate rival prices. Last observed advertising, availability, accumulating brand and demand error inform subsequent plans. Forecast adjustments stay between 0.8 and 1.2. No model weights are trained.

**How is the comparison fair?** Each company decides from the previous closed ledger. A seed and month identify paired external draws. All branches replan each month and only the target price is adjusted after planning, within limits. Changing an event does not change the random draw sequence. A branch uses numerical policies even if its prefix involved a person.

**How do you benchmark it?** Thirty seeds × three policy variants × three sectors. Fixed competitors use the reference price or a 10% discount, fixed target stock and promotion at 3.5% of the reference scale. The research tab uses 20 consecutive seeds starting at the current seed. Win counts exclude ties.

**How do you test model bias?** Rotate the candidate order and log the original rank. Compare selection frequencies under several permutations of identical inputs before making claims. The bundled run is one integration check. A rigorous comparison would swap company roles and repeat many seeds.

**What fails safely?** Timeouts, missing models and invalid indices trigger a labelled fallback. The model receives a compact simulated state. API calls are restricted to the local service. No API key is embedded.

**What would you improve for scale?** Cache rolling price estimates, compute total attraction once per market, distribute independent seeds across workers and limit simultaneous model requests. Benchmark latency before increasing company count.

## Optional data science workflow

Download a CSV in Research. In a virtual environment run:

```sh
python -m pip install -r requirements.txt
python analysis.py policies.csv
```

The script uses pandas, NumPy and Plotly to plot matched profits and compute 95% paired bootstrap intervals using 5,000 resamples. These intervals describe variation within synthetic simulations. They cannot validate the underlying economic assumptions.

## Container

```sh
docker build -t rivalscope .
docker run --rm -p 127.0.0.1:4173:4173 rivalscope
```

This starts the dashboard. For a host model on Docker Desktop add `-e OLLAMA_HOST=host.docker.internal:11434` to docker run if the local service accepts container connections. Keep the application private to your machine. Use the static build for public hosting.

## Source map

- market.js handles validation, economics, planning and counterfactuals.
- research.js parses commands, aggregates results and runs experiments.
- agent.js and server.js implement the local inference boundary.
- record.js and evidence.js generate and retain the model trace.
- ui.js, style.css and index.html implement the browser application.
- market.test.js and benchmark.js contain tests and policy comparisons.
- analysis.py is optional and independent of the simulation.
