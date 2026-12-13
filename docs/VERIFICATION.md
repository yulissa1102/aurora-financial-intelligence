# Release verification · v1.0.0

Reproduce on a fresh installation using [English](../README.md) or [简体中文](../README.zh-CN.md). The reference environment is macOS 15.2 arm64, Node 24.24.0, npm 10.9.2, Python 3.12.10 and Google Chrome 159.0.8154.58. Playwright launches the installed Chrome channel in a new browser context. No user profile or camera is required.

## Checks

| Command | What to look for |
|---|---|
| `npm test` | 20 tests, including basis point conversion, cash reallocation, individual bond terms, USD loss, VaR and CVaR at seed 641002 |
| `.venv/bin/python -m unittest discover -s tests` | 3 API tests including cache behaviour and keyless operation |
| `npm run build` | Type checking and production output in dist |
| `npm run test:release` | With a running default server, verify health, WebGL 2, local texture responses, all six modules, local Copilot and both README allocations at 0 and +100 bp. Check for unexpected network origins, browser errors and failed responses |
| `node tests/production.mjs` | With dist and .venv present, start a separate FastAPI server on 8766, exercise Chrome with WebGL 2 enabled and with context creation blocked, then shut it down |

The release check accepts `AURORA_URL=http://127.0.0.1:5181` for a second server. It uses a fresh browser context with no saved portfolio or data. Keep the key unset. Passing `-- --screenshots` to `npm run test:release` replaces the four README PNGs with 1600 × 1000 browser captures. The simulation is deterministic, but clocks, lighting and particle positions can vary.

For an independent reconstruction, use separate new parent folders for the Git checkout and extracted release archive. Start each without .env, node_modules, .venv or .local. Run npm ci with an empty npm cache, then start the development server with pip caching disabled. Run all checks above in the copy. Compare [both tables](../README.zh-CN.md#分析案例) with the terminal output. The stock index close, net flows, simulated VIX, climate scores and three-country exposure summary are additional checks.

## Scope

The command, display, interaction, flow and module tests use port 5173. The camera test loads the optional local model against synthetic video. The hand-control test uses synthetic landmarks. Run `npm run setup:gestures` before those two tests, followed by `node tests/camera.mjs` and `node --import tsx tests/handControl.mjs`. They check track shutdown, open-palm targeting, the V gesture and thumb pause/resume.

In a separate hands-on test with a physical webcam, Yulissa Zhang found that AURORA recognised her gestures reliably.

The endurance script samples heap and resource counts during a short run. It cannot rule out all leaks. Local checks do not establish sustained GPU performance on other devices, production security, microphone behaviour, Safari or Windows support, uninterrupted provider access or paid model quality.
