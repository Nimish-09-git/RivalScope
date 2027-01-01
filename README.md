![RivalScope · Multi-agent strategy lab](banner.svg)

# RivalScope

[**Open the live simulator**](https://rivalscope-lab.vercel.app) · [Technical guide](GUIDE.md) · [Recorded model decisions](evidence.js) · [Tests](market.test.js)

A market simulator for comparing human decisions, language-model choices and numerical planning. Compete on price, production and promotion across three fictional Indian markets. Replay a decision and see how rivals respond.

![RivalScope product walkthrough](demo.gif)

## Try a 60-second experiment

1. Open **Explore demo**. Look at monthly profit during the supply squeeze in month six.
2. Open **Scenario lab**. Select M6 and Voltis. Compare the three final cash balances. Demand and cost draws are identical across branches.
3. Open **Research** and run 60 trials. Does discounting still help when external conditions change?
4. Check **Agents** for the decisions behind the result and **Reports** for a printable brief.

**Same-device multiplayer** · Choose New simulation → Duel. Pass the device between two players. Both firms decide from the same public information and settle simultaneously. In Arena and Ollama runs, the local model can also select a market news topic. All headline figures come from settled accounts.

The hosted app runs in your browser. It includes a recorded Qwen experiment. Live model inference runs on your machine with Ollama. The UI identifies numerical fallbacks.

## Local setup

Requires Node.js 22 or newer. No npm dependencies.

```sh
git clone https://github.com/Nimish-09-git/RivalScope.git
cd RivalScope
npm start
```

Visit [127.0.0.1:4173](http://127.0.0.1:4173). For model decisions, install Ollama, start its service and run `ollama pull qwen2.5:0.5b`. Choose **New simulation → Arena**. Your choices control Voltis, Kairo consults Qwen and the remaining firms plan numerically. **Ollama** mode gives two firms independent model requests. Change OLLAMA_MODEL to use another installed model.

| Command | Purpose |
| --- | --- |
| npm test | Run 13 tests, including settlement and recorded decision replay |
| npm run benchmark | Run 270 matched simulations |
| npm run build | Create dist/RivalScope.html for portable offline use |
| node record.js | Replace the saved six-round evidence with a fresh local Ollama run |

## How decisions work

```mermaid
flowchart TD
  A[Seed and events] --> B[Current conditions]
  B --> C[Independent company planners]
  H[Observed history] --> C
  C --> D[Rank affordable plans]
  D --> E[Model or numerical selection]
  U[Founder decision] --> F[Simultaneous settlement]
  E --> F
  F --> H
  H --> G[Reports and timeline branches]
```

The planner evaluates 45 price and promotion combinations and an idle option. The language model can choose only from up to four validated candidates. It cannot assign itself sales or cash. The agent records the choice, its short intent label, the actual outcome and forecast error inputs. An unavailable model triggers a visible fallback. Numerical planners use rolling price estimates, recent demand error and configurable objectives.

![Simulator dashboard](dashboard.png)

## Measured results

Mean simulated annual profit in rupees, with 30 paired seeds per sector. Each run substitutes one policy for Voltis while its competitors adapt.

| Sector | Planner | Fixed | Discount | Planner beats both |
| --- | ---: | ---: | ---: | ---: |
| Electric scooters | ₹89,73,594 | ₹86,11,252 | ₹73,75,735 | 21/30 |
| Smartphones | ₹90,79,770 | ₹87,61,656 | ₹89,32,765 | 15/30 |
| Running shoes | ₹94,09,387 | ₹62,45,770 | ₹96,06,444 | 5/30 |

The planner wins most often in scooters. The discount baseline earns more on average in shoes. These experiments change pricing, advertising and inventory together. They do not isolate the effect of agent memory or evaluate the language model. The model trace is a separate six-round integration experiment. Its small sample and possible selection-order bias limit conclusions.

## Limits

Data and demand coefficients are synthetic. Firms have equal opening cash, unsold units are liquidated, and fixed costs, taxes, borrowing and repeat purchases are omitted. India supplies the market context, denominations and event examples. This is a teaching and experimentation tool. No business forecasts or investment recommendations.

Created by Nimish Deshmukh.
