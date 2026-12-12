[English](README.md) | [简体中文](README.zh-CN.md)

# AURORA | Global Financial Intelligence Platform

**Designed & Developed by Yulissa Zhang** · [Download v1.0.0](https://github.com/yulissa1102/aurora-financial-intelligence/releases/download/v1.0.0/AURORA-v1.0.0-source.zip) · [Quick start](#quick-start)

How much interest rate risk would a portfolio shed by holding more cash, and how much expected return would it give up? AURORA lets you change the allocation, rerun the shock and inspect the assumptions behind the result.

[![AURORA running in Demo Mode with an Asia-Pacific globe, illustrative markets and risk indicators](docs/images/overview.png)](docs/images/overview.png)

## 60-second walkthrough

Imagine a portfolio review before a rate decision. A colleague suggests raising cash from 5% to 20%. You need to explain both the protection and its cost.

1. **0–20 s** · Open **Scenario Lab**. Compare a neutral scenario with a 100 basis point rate rise on USD 100,000.
2. **20–40 s** · In **AI Copilot**, enter `Set Cash to 20%`. Close the chat to inspect all ten weights and the risk–return curve in **Portfolio Galaxy**.
3. **40–60 s** · Return to **Scenario Lab**. Repeat the shock. Compare the dollar impact with the one-year return available before the shock.

## Featured analysis

### Does a larger cash buffer help?

Use a fresh tab in **Demo Mode** without an API key. The left panel initially shows a multi-factor preset. Replace **all six** inputs before running the first test.

1. In **Scenario Lab** (5), set Fed funds to **0 bp**, Oil to **0%**, USD index to **0%**, China GDP to **0 pp**, Carbon to **USD 0/tCO₂** and Volatility to **0%**. Keep **10,000** paths. Click **Run Simulation** and wait for VaR / CVaR.
2. Change only **Fed funds** to **100 bp** (+1 percentage point). Run again. Read **Impact analysis** on the right.
3. Open **Portfolio Galaxy** (7). Use **AI Copilot → Local Demo Assistant** to submit `Set Cash to 20%` **once**. Close the panel. A single update avoids intermediate rounding from multiple slider changes. Repeat steps 1–2 with the new weights.

| Cash | Rate shock | 1Y expected return | Shock P&L on USD 100,000 | Annual volatility | 95% VaR / CVaR, 1Y |
|---:|---:|---:|---:|---:|---:|
| 5% | 0 bp | 6.87% | $0 | 9.87% | 9.3% / 12.6% |
| 5% | +100 bp | 3.11% | −$3,759 | 9.87% | 12.5% / 15.7% |
| 20% | 0 bp | 6.26% | $0 | 8.32% | 7.4% / 10.3% |
| 20% | +100 bp | 3.19% | −$3,071 | 8.32% | 10.1% / 12.9% |

**Interpretation.** In this model, holding more cash reduces the incremental shock loss by **USD 687.60** before rounding, at a cost of **0.612 percentage points** of baseline expected return. A positive stressed return can coexist with negative shock P&L because P&L measures the change from baseline. At this particular shock the two stressed returns are only about 0.08 percentage points apart.

[![Scenario Lab with only Fed funds at 100 bp, expected return of 3.11% and incremental P&L of minus USD 3,759](docs/images/scenario.png)](docs/images/scenario.png)

<details>
<summary>Reconcile the weights, dollars and tail risk</summary>

In screen order (US, Australian, Chinese and emerging market equities, government bonds, corporate bonds, REITs, gold, cash, green bonds), the weights in percent are `22/13/9/7/14/9/6/8/5/7` and `18/11/8/6/12/7/5/7/20/6`.

The [engine](src/finance/model.ts) sums each weight times its assumed return change. The two changes are −3.75895% and −3.07135%. Multiplying by USD 100,000 gives −$3,758.95 and −$3,071.35. For government bonds the parallel shift gives −6.4 × 0.01 + ½ × 53 × 0.01² = −6.135%. Cash has an assumed +0.5 percentage point sensitivity per +100 bp.

The model holds covariance fixed under a rate-only shock. One-year loss VaR and the average of the worst 5% of returns expressed as a loss use 10,000 lognormal paths, 12 monthly steps and seed **641002**. Match the displayed values to the nearest dollar, 0.01 percentage point for returns and volatility, and 0.1 point for tail risk. The [regression test](tests/model.test.ts) checks unrounded values to 10⁻⁹. Sensitivities are illustrative. Yield curve twists, jumps, liquidity and trading costs are outside the model. Educational use only.

</details>

## Explore the platform

| View | Try it | Result and evidence |
|---|---|---|
| Capital Flows | Select Shanghai, then compare with Tokyo under All routes | Shanghai receives 68, sends 161 and nets −93. Net to Tokyo is 38. All figures are simulated annual USD billions across [18 cities and 27 routes](src/data/markets.ts). |
| Markets | Select S&P 500 → Candles → CSV | Inspect the generated OHLC series ending at 5,872.16 index points on 2024-11-15. [Seeded prices](src/finance/series.ts). |
| Time Machine | Select the 2020 window and pause at the March 23 milestone | VIX 56.84 and S&P drawdown −20.92% are simulated. [Event dates and references](src/data/timeline.ts) are historical. |
| Scenario Lab | Run the isolated +100 bp shock | Compare return, shock P&L and simulated tail losses using [assumed sensitivities](src/finance/model.ts). |
| Climate Intelligence | Select 3°C → Physical risk, then switch countries | Australia scores 94.5 and China 70.5 on the [illustrative scale](src/data/climate.ts). |
| Portfolio Galaxy | Change a weight or apply the cash command above | Weights rebalance to 100%. See the allocation, estimated frontier and [portfolio risk](src/finance/model.ts) change together. |
| AI Copilot | Ask `Compare China, Australia and the United States` in a fresh demo | At 2°C, illustrative asset exposures are 35%, 28% and 25%. The [local command handler](src/finance/commands.ts) opens the comparison. |

[![Shanghai and Tokyo in the simulated annual capital network](docs/images/flows.png)](docs/images/flows.png)
[![Portfolio Galaxy after one change to 20% cash, with 6.26% baseline expected return](docs/images/portfolio.png)](docs/images/portfolio.png)

## Project contribution

Yulissa Zhang defined the portfolio questions, selected the academic ESG cases and directed the visual and interaction design. The product connects financial assumptions to a globe, asset-level charts and a repeatable allocation comparison. **Codex** assisted implementation, testing and release preparation. **AI Copilot** is the separate in-product interface for validated analysis commands. The three ESG positions are personal academic views. Supporting evidence and company scores are left open where unavailable.

## Quick start

On Mac, install [Node.js 24 with npm](https://nodejs.org/) and [Python 3.12](https://www.python.org/downloads/). Use a WebGL 2 browser. No key, camera or `.env` is required. Choose one route.

**Release ZIP** · Download [AURORA-v1.0.0-source.zip](https://github.com/yulissa1102/aurora-financial-intelligence/releases/download/v1.0.0/AURORA-v1.0.0-source.zip) to Downloads. In Terminal run the following. If Finder already extracted it, skip `unzip`.

```sh
cd ~/Downloads
unzip AURORA-v1.0.0-source.zip
cd AURORA-v1.0.0
npm ci
npm run dev
```

**Git clone** · With Git installed, run the following in a new parent directory.

```sh
git clone --branch v1.0.0 https://github.com/yulissa1102/aurora-financial-intelligence.git
cd aurora-financial-intelligence
npm ci
npm run dev
```

GitHub’s **Code → Download ZIP** uses a different folder name. Open the extracted directory containing `package.json` and run the same two npm commands. On Mac you can also double-click `start-aurora.command` there, or run `zsh start-aurora.command`.

Wait for Uvicorn to start, then open [http://127.0.0.1:5173](http://127.0.0.1:5173). After the skippable intro you should see the Asia-Pacific globe, market panels and **Demo Mode**. Ctrl+C stops both processes. The first installation requires access to npm and PyPI. Startup creates `.venv` and runs FastAPI on 127.0.0.1:8765 behind Vite. Subsequent default demos can run offline. If both default ports are busy, use `AURORA_PORT=5181 AURORA_API_PORT=8781 npm run dev` and open port 5181.

## Data and methods

- **Demo** uses a fixed illustrative snapshot dated 2024-11-15 16:00 UTC. City flows represent one hypothetical year, with no observation year or transaction feed. Replay prices and climate scores are synthetic. Clocks use system time and simplified trading hours.
- **Optional official data** requires the backend and internet. Select **Demo Mode → Real data mode** for ECB USD per EUR reference observations (up to 260 business days, Markets → EUR/USD → Line or Area) and World Bank annual GDP in current USD for China, Australia and the US from 2010 where available. No key required. Cached or unavailable series are labelled. Other views remain simulated.
- **Copilot** uses bilingual rules and templates by default. For optional model-assisted conversation, copy `.env.example` to `.env`, set `OPENAI_API_KEY` on the server and restart. Up to eight messages and numerical context go to the configured Responses endpoint. Validated commands control the app. Failed calls fall back to local rules. Provider charges may apply.
- **Gestures** are optional. Run `npm run setup:gestures` once online before starting or building. Press **G → Enable camera** on localhost or HTTPS and grant access. Move with an open palm, select with a V sign for 0.4 s, pause or resume with a thumbs-up for 0.7 s. Reopen your palm between actions. Rotate your wrist, swipe to switch views or spread two palms to zoom. Close the camera from the tracking hint. Frames stay in the browser. Optional speech recognition may use a browser vendor service.

See [financial methods](docs/MODELS.md), [sources and attribution](docs/SOURCES.md) and [third-party licences](public/licenses/). Original project code has no separate reuse licence in this release.

## Stack and verification

React, TypeScript, Vite, Zustand, Three.js / GLSL, ECharts and Web Workers power the interface. FastAPI, HTTPX and SQLite handle optional data and AI requests. [Architecture](docs/ARCHITECTURE.md) · [Deployment](docs/DEPLOYMENT.md) · [Verification](docs/VERIFICATION.md)

Tested on Apple silicon, macOS 15.2, Node 24.24.0, npm 10.9.2, Python 3.12.10 and Chrome 159.0.8154.58 via Playwright. Run `npm test`, `.venv/bin/python -m unittest discover -s tests` and `npm run build`. With the default demo running, use `npm run test:release` in a second terminal. Without WebGL 2, use the analysis panels. Physical camera accuracy, speech, Safari, Windows and a paid OpenAI call were not verified.
