# Data, rights and attribution

AURORA is an independent educational project by Yulissa Zhang. No data provider or university has endorsed it. Provider access and redistribution are different questions. Check the linked terms and individual series metadata again before public or commercial redistribution.

## Connected sources

| Provider | Observation and cadence | Use in the app |
|---|---|---|
| [ECB Data Portal](https://data.ecb.europa.eu/help/api/data-examples) | [EXR.D.USD.EUR.SP00.A](https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?lastNObservations=260&format=csvdata) · USD per EUR · up to 260 business-day reference observations | Markets → EUR/USD → Area or Line. Source ECB. No intraday pricing or OHLC inference. See [ESCB statistics reuse policy](https://www.ecb.europa.eu/stats/ecb_statistics/governance_and_quality_framework/html/usage_policy.en.html). Cite the source and identify transformations. |
| [World Bank Indicators v2](https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api) | [WDI NY.GDP.MKTP.CD](https://data.worldbank.org/indicator/NY.GDP.MKTP.CD) · annual GDP, current USD · AUS, CHN and USA from 2010 when supplied | Copilot comparison and data inspector. Latest common year, divided by 10¹² in the chart. World Bank, World Development Indicators. [Dataset terms](https://www.worldbank.org/ext/en/legal/terms-conditions/datasets) generally apply CC BY 4.0 with additional conditions and third-party exceptions. |

Both adapters use provider-hosted endpoints. No key is needed for these selected calls. The backend writes successful responses to SQLite with a six-hour freshness window. A failed refresh can use the saved response. Browser storage provides an additional same-origin copy. Clear site data and remove the local SQLite cache if a clean data state is required. Neither cache is included in the distribution.

Data objects record source, timestamp, frequency, unit, currency, geographicLevel, dataStatus, lastUpdated and methodology. Source timestamp is the observation period. Last updated is local retrieval time for official series and a fixed scenario timestamp for fixtures. The status union reserves LIVE and DELAYED for future validated adapters. Active statuses are HISTORICAL, CACHED, SIMULATED and UNAVAILABLE. A cache never turns into a live quote.

The default mode uses local fixtures only. Currency crosses, stock indices, risk scores, flows, ESG assumptions, price paths and hypothetical portfolios are independent teaching data. The overview remains a sample snapshot in mixed mode. Clocks show the computer’s current time. Approximate cash sessions are clock-derived. The time machine links three documented milestones per window. Each anchor below is paired with two dated releases in [the timeline data](../src/data/timeline.ts). The date offsets use calendar days in UTC. All prices, pre/post-event moves and stress scores in those windows are synthetic.

The [18 centres and 27 directed routes](../src/data/markets.ts) represent a single hypothetical year, in billions of USD. Their date stamp identifies the demo snapshot only. There is no observation year or real transaction feed. Coordinates locate cities, while amounts and direction are illustrative. No national series is allocated to cities. See [accounting conventions](MODELS.md#regional-transmission-and-bilateral-accounting).

## Replay anchors

| Day | Source |
|---|---|
| 2008-09-15 | [Federal Reserve History on Lehman Brothers](https://www.federalreservehistory.org/essays/support-for-specific-institutions) |
| 2016-06-23 | [UK Parliament on the EU referendum](https://erskinemay.parliament.uk/section/16733/the-referendum-and-its-result) |
| 2020-03-15 | [Federal Reserve implementation note](https://www.federalreserve.gov/newsevents/pressreleases/monetary20200315a1.htm) |
| 2022-03-16 | [FOMC statement](https://www.federalreserve.gov/newsevents/pressreleases/monetary20220316a.htm) |
| 2023-03-10 | [FDIC annual report, p. 9](https://www.fdic.gov/about/financial-reports/reports/2023annualreport/2023-arfinal.pdf#page=9) |
| 2024-08-05 | [BIS on carry trade unwinding](https://www.bis.org/publications/qr-202409/carry-off-carry-on) |

## Other providers reviewed

These services are **not connected**. Do not attribute the fixture data to them.

- [IMF](https://data.imf.org/en/Resource-Pages/IMF-API) and [BIS](https://data.bis.org/help/tools) offer SDMX. Resolve each dataflow, attribution, revision handling and redistribution terms before adding a series.
- [FRED](https://fred.stlouisfed.org/docs/api/terms_of_use.html) involves API credentials and rights held by underlying providers. [Alpha Vantage](https://www.alphavantage.co/support/) has key, entitlement and quota constraints. An available API key alone does not establish display rights.
- [RBA](https://www.rba.gov.au/copyright/) generally permits reuse with attribution subject to exceptions. [Our World in Data](https://ourworldindata.org/faqs) includes third-party material governed by source-specific terms.
- [NGFS scenarios](https://www.ngfs.net/ngfs-scenarios-portal/data-resources/) have model, vintage and usage conditions. [GDELT](https://blog.gdeltproject.org/ukraine-api-rate-limiting-web-ngrams-3-0/) has rate limits. Article text and images can carry independent rights.

## Rendering and local inference

- Earth texture inputs are [NASA Earth Observatory Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) and [Blue Marble Next Generation, July 2004](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/). Night-light composite from NASA Earth Observatory, Joshua Stevens, based on Suomi NPP VIIRS observations. Blue Marble by Reto Stöckli, NASA Earth Observatory. Colour, resolution, light extraction and shading have been adapted for AURORA. Follow [NASA media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/) and retain credit. No NASA marks are used.
- Boundaries derive from [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) via [world-atlas](https://github.com/topojson/world-atlas) at 1:50m. These simplified boundaries are for visualisation only. AURORA takes no position on disputed borders. Clouds, star layers, shaders, paths, audio and brand graphics are procedural or authored in the project.
- To regenerate map assets, put the [night source](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144898/BlackMarble_2016_3km.jpg) at `.local/night.jpg` and [day source](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x5400x2700.jpg) at `.local/day.jpg`. Run `node scripts/maps.mjs`. Processed assets are included.
- [Google AI Edge MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js) runs locally. The WASM files come from @mediapipe/tasks-vision 0.10.22-rc.20250304 under Apache 2.0. The separate [Google hand model](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) is excluded from the release. Running `npm run setup:gestures` obtains version 1 directly from Google, subject to its own terms, and verifies SHA-256 `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`. The runtime is copied locally by npm from the locked package.
- Inter, IBM Plex Mono and Cormorant Garamond come from Fontsource. Icons use Lucide. Third-party packages retain their own copyrights and licences. See [lockfile](../package-lock.json) for versions and [notices](../public/licenses/) for attribution, including the font licences and Apache ECharts NOTICE.
