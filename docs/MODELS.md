# AURORA financial methods

**Illustrative Scenario / Educational Use.** These are reproducible teaching models. The input estimates, sensitivities, exposures and paths have no empirical calibration. No backtest or return forecast is implied.

## Units and portfolio

The code lives in [model.ts](../src/finance/model.ts). Weights in the editor are whole percentages. Remainders go to the largest fractional residuals, preserving 100%. The optimizer uses unrounded decimal weights and rounds only when a mix is applied. Short positions and leverage are excluded.

| Asset | Annual mean | Annual σ | Equity factor | Rates factor | Resources factor |
|---|---:|---:|---:|---:|---:|
| US equities | 8.7% | 17.5% | .90 | -.10 | 0 |
| Australian equities | 7.9% | 19.0% | .76 | .05 | .38 |
| Chinese equities | 9.2% | 24.0% | .56 | .10 | .35 |
| Emerging markets | 9.6% | 22.0% | .78 | .02 | .36 |
| Government bonds | 4.2% | 6.3% | -.10 | .88 | 0 |
| Corporate bonds | 5.5% | 9.0% | .32 | .72 | .04 |
| REITs | 7.3% | 18.5% | .60 | .43 | .10 |
| Gold | 5.2% | 14.5% | -.12 | .10 | .53 |
| Cash | 3.0% | .6% | 0 | .04 | 0 |
| Green bonds | 4.9% | 8.0% | .17 | .77 | .04 |

For independent unit factors, R = LLᵀ + diag(1 − row norm²). The residual variance is nonnegative for all rows. Σ = diag(σ) R diag(σ). Annual expected arithmetic return is wᵀμ. Annual volatility is √(wᵀΣw). Ex ante Sharpe is (return − 3%) / volatility. Asset contribution to variance is wᵢ(Σw)ᵢ / (wᵀΣw). A hedge may contribute a negative share.

The 91-point efficient frontier solves min ½wᵀΣw − λwᵀμ by pairwise weight transfers on the simplex. The first point has λ = 0. Maximum Sharpe is the best sampled ratio. It is approximate. The plotted minimum and maximum may move slightly after whole-percent rounding. The spatial curve maps volatility to x and depth and expected return to height. Planet radius grows with square root of weight. Colour grades from ice through teal to gold with expected return. Radius of orbit increases with σ. Links show pair correlations above .42.

## Scenario Lab

Use six inputs in the displayed order. Divide the shock vector by [100 bp, 10%, 10%, 1 percentage point, USD 100/tCO₂, 10%]. Each row of the **Model assumptions** table gives assumed percentage points of additional annual return per step. The incremental return is row dot scaled vector divided by 100. The starting carbon price is assumed zero. A volatility shock of 25 means a 25% relative increase, multiplying portfolio σ by 1.25. Volatility also has a separate coefficient on expected return. No covariance re-estimation is performed.

Fixed income adds −Dmod Δy + ½C(Δy)² with Δy = bp / 10,000. Government, corporate and green bonds use (6.4, 53), (4.8, 31) and (5.5, 40) for modified duration in years and convexity in years². This assumes immediate parallel pass-through. At +100 bp the government bond term is −6.135%. Large moves, nonparallel curves, callable debt and credit defaults require richer valuation. Shock P&L shows the incremental change on a hypothetical USD 100,000. The stress ring location is a narrative choice and does not calibrate returns.

The separate company example computes cost of equity using CAPM = r + β × market premium. Inputs are r = 3% + shock, β = 1.1, premium = 5.5%. WACC = 70% × equity cost + 30% × (4.5% + shock) × (1 − 25%). DCF sums the present values of USD 10m through 14m annual cash flows over five years, plus the discounted terminal value FCF₅ × 1.02 / (WACC − .02). The engine rejects discount rates at or below perpetual growth. This illustration has no issuer linkage.

## Distribution and replay

A worker draws normal innovations with Box–Muller from a seeded 32-bit LCG. Each path starts at 1. Monthly wealth multiplies by exp((ln(1 + μp) − σp²/2)/12 + σp Z/√12). The default is 10,000 paths and 12 steps. This aggregate constant-mix approximation matches the expected annual gross return. Tail dependence, jumps, trading costs and liquidity are absent.

VaR is the negative 5th percentile of one-year returns. CVaR is the negative average of the worst 5%. A negative loss quantile denotes a gain. The 95% prediction interval uses the 2.5th and 97.5th percentiles. It is an outcome range, not an estimate of sampling error. Maximum drawdown per path is the largest 1 − wealth / running peak. The panel reports its median. Eighteen paths are drawn. Histogram labels are bin centres.

Synthetic chart observations use independent and common seeded innovations. Sampling uses 79 five-minute marks or 6, 22, 66, 252, 1,260 or 2,520 weekdays. Comparisons show 100 × (P/P₀ − 1). Heatmaps use Pearson correlation of aligned simple returns. Benchmark sparklines are compact illustrative trend samples. The synthetic curve is a separate cross-sectional fixture.

The replay window spans days −14 to +28 around each cited event. The stress function combines a Gaussian hump, oscillation and drift. Equity, VIX, gold, 10Y yield and oil map this same factor into independent teaching units. Equity drawdown uses the running peak of the simulated index. Dates anchor the exercise. The lines do not reproduce actual event returns.

The risk indicator uses min(100, round(2.6 × VIX)). It is a UI heuristic. The clock uses IANA time zones. Market hours follow simplified weekly schedules without exchange holidays or half days.

## Climate

The twelve synthetic profiles at 2°C are in [climate.ts](../src/data/climate.ts). Multipliers for warming T are .6+.2T for emissions, .7+.15T for intensity, T/2 for physical risk, (5−T)/3 for transition risk, finance and pricing, 1.4−.2T for renewables and .64+.18T for exposure. Limits are explicit in code. Higher warming can coincide with lower assumed transition effort. These stress illustrations are independent of official climate pathways. Company decisions are Yulissa Zhang’s supplied academic views. Scores, supporting evidence and engagement findings remain pending.

## Reading

[CFA Institute on portfolio mathematics](https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/portfolio-mathematics) covers portfolio moments. [CFA Institute Research Foundation](https://rpc.cfainstitute.org/sites/default/files/-/media/documents/book/rf-publication/1992/rf-v1992-n5-4438-pdf.pdf#page=112) discusses duration and convexity.

## Regional transmission and bilateral accounting

Scenario Lab uses 14 deliberately hypothetical multi-asset portfolios, one per market. The weights in [regions.ts](../src/finance/regions.ts) sum to 100 in each row. They represent illustrative investor exposures to the ten model assets. For example the China basket assigns 64% to Chinese equities, 10% each to emerging markets and government bonds, 6% to corporate bonds, 5% to REITs and 5% to green bonds. The Regions panel exposes every weight. The signed impact is the weighted sum of the asset price shocks, separate from baseline returns. Country colours saturate at roughly 20% absolute change. The overlay is unsuitable for inferring national growth, balance sheets or actual holdings. The scenario risk index caps the sum of the rounded volatility score and two points per percentage point of negative user-portfolio impact at 100. It is a transparent teaching heuristic.

Directed flows count each edge once for its sender and once for its recipient. Net = inbound − outbound. Gross = inbound + outbound. Concentration = largest counterparty gross / all gross within the filter. The bilateral number labelled “Net to” takes the recipient's perspective. All edges are illustrative annual USD billions.
