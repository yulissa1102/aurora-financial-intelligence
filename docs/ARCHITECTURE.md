# System architecture

## Runtime boundaries

The application uses React, TypeScript, Zustand, Vite, Lucide, Apache ECharts and direct Three.js WebGL 2. The renderer owns a single animation clock for the world. A second small context draws the assistant particle orb. React owns interface state. Python provides the optional FastAPI gateway and SQLite persistence. Keeping the financial engine in TypeScript lets a local demo run without Python, credentials or internet access after installation.

| Directory | Responsibility |
|---|---|
| src/main.tsx and src/store.ts | Shell, keyboard routing, mode transitions and shared commands |
| src/engine | Camera, geographical projection, GLSL, routes, planets, film output, sound and gesture recognition |
| src/data | Seeded quotes, positions, API metadata, cache and synthetic climate profiles |
| src/finance | Model primitives, constrained optimizer, time series, worker and validated command dispatcher |
| src/ui | Lazy modules, ECharts integration, panels, interaction and bilingual assistant |
| backend | Provider allowlist, HTTP client, SQLite cache, health and optional Responses API |
| public | Local media, country raster, installed WASM and optional hand model |
| scripts | Startup, map preparation and local MediaPipe setup |
| tests | Node numerical tests, Python API tests and Playwright inspection scripts |

## Geographical rendering

The sphere normal at latitude φ, longitude λ is (cos φ sin λ, sin φ, cos φ cos λ). A rotated sphere matches equirectangular texture coordinates. The vertex shader offsets surface geometry slightly by brightness, a relief approximation. The fragment shader blends daylight, land/ocean mask, moving synthetic cloud UVs, specular water, night-light extraction and a view-dependent limb. A larger back-facing shell evaluates atmospheric falloff. Mip sampling, layered additive geometry and sprites provide localized glow. [Optics](../src/engine/optics.ts) renders the world into a depth-textured half-float target when supported. A separable blur at one quarter of each dimension extracts bright regions. The composite pass approximates depth of field and compresses highlights. The focus distance travels with the globe-to-galaxy transition. Low quality bypasses the passes. Without a float colour attachment the target uses unsigned bytes. The solar terminator follows an artistic animation, independent of UTC ephemerides.

Routes interpolate vectors around the great-circle axis and lift intermediate samples above the globe. A fragment shader animates head and tail intensity along the tube. Instanced particle highlights follow matching angular interpolation, altitude and phase on the GPU. Depth tests occlude rear arcs and a position test hides rear markers. Label priorities suppress most collisions. A separate colour lookup reads country IDs. A raycast samples that same atlas for double-click selection. Small islands and boundaries are limited by the 4096 × 2048 raster. The climate palette covers twelve illustrative countries. The separate shock palette encodes returns on fourteen explicitly hypothetical regional portfolios. The galaxy reuses position buffers and tests projected labels against other labels, planet radii and samples of the efficient frontier.

## Data and computation

GET /api/health returns readiness and a boolean for key configuration. GET /api/data concurrently queries the two named provider adapters. The real-data toggle initiates retrieval. SQLite holds a per-provider response body. A stale response retains its original retrieval time and is marked CACHED. Successful browser copies are stored in localStorage. Portfolios are local to the browser origin.

The scenario and allocation views share model.ts. The synchronous summary is cheap. Worker jobs run the full simulation and are terminated on superseding inputs. A seeded generator makes model and chart test results deterministic. The asset coefficients and yield shocks live in model.ts. The geographically labelled baskets live in regions.ts. The assistant and the sliders share the same factor limits. Capital flows are aggregated by directed edge in flows.ts.

## AI and privacy

In local mode, English or Chinese phrases map to a finite command vocabulary. The local assistant returns template summaries. With a configured server key, POST /api/copilot sends up to eight messages plus the active numerical context to the configured [OpenAI Responses API](https://developers.openai.com/api/docs/guides/function-calling). A strict function schema constrains the response. The browser validates it with Zod, checks exact enum targets and bounds, then dispatches a fixed action. No model-generated scripts, arbitrary network tools or filesystem operations run. Failed provider requests use local recognition. Chat history lasts for the open panel.

Hand frames are read only after the camera button is clicked. No image or video payload is sent to FastAPI. The close action stops tracks and releases inference. Browser speech recognition is separate and can involve a browser vendor’s service. The application does not control that provider’s retention. Voice playback is opt-in. Web Audio synthesis starts muted. Enabling the score before recording routes a separate copy of the synthesized master into MediaRecorder. Otherwise the output is silent. The capture canvas composites the local renderer, projected markers and titles. It has no microphone, camera or desktop input. The recording stops at the end, on exit, or when the user stops it. Audio nodes and media tracks are disconnected on completion.

## Performance and portability

The render loop skips hidden tabs. Auto quality adjusts pixel ratio, lower tiers reduce star count and cloud strength, and narrow devices use a 4K night texture. Point clouds use buffer attributes. ECharts, analysis screens, hand inference and model controls are split into chunks. The source textures are JPEG/PNG. There is no KTX2 pipeline or mandatory post-processing chain. Some devices may lack WebGL 2, browser fullscreen, speech APIs or MediaRecorder. The two-dimensional analysis modules remain accessible without WebGL.
