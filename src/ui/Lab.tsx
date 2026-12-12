import { regionalMoves, stressScore } from '../finance/regions'
import { useEffect, useMemo, useState } from 'react'
import { X, Play } from 'lucide-react'
import { set, useApp, get, notify, aim } from '../store'
import {
  assets,
  codes,
  metrics,
  allocate,
  normalize,
  presets,
  factors,
  neutral,
  frontier,
  coeff,
  capm,
  wacc,
  dcf,
  type Result,
  mu,
  sigma,
  rf,
} from '../finance/model'
import { pct, fmt, cities } from '../data/markets'
import { Bars, Chart, line } from './Chart'
const pc = (v: number) => pct(v * 100)
export function run(shocks: number[], origin = 0) {
  const { lat, lon } = cities[origin]
  const s = metrics(get().weights, shocks)
  aim(lat, lon, 0.94)
  set({
    shocks,
    shock: get().shock + 1,
    origin,
    stress: Math.min(0.96, Math.max(-s.change, 0) * 5 + shocks[5] / 200),
    vix: 16.24 * (1 + shocks[5] / 100),
    auto: false,
  })
}
function Scenario() {
  const { shocks } = useApp()
  const [selection, pick] = useState(
      shocks.some(Boolean) ? presets.findIndex(([, a]) => a.every((x, i) => shocks[i] === x)) : 1,
    ),
    [values, adjust] = useState(shocks.some(Boolean) ? shocks : presets[1][1])
  return (
    <>
      <h3>Scenario Lab</h3>
      <h4>Macro preset</h4>
      <select
        aria-label="Scenario preset"
        className="wide"
        value={selection}
        onChange={(e) => {
          pick(+e.target.value)
          adjust(presets[+e.target.value][1])
        }}
      >
        <option disabled value={-1}>
          Custom scenario
        </option>
        {presets.map(([name], i) => (
          <option value={i} key={i}>
            {name}
          </option>
        ))}
      </select>
      {factors.map(([name, unit, min, max, step], i) => (
        <label className="slider" key={i}>
          {name}
          <b>
            {values[i]} {unit}
          </b>
          <input
            type="range"
            aria-label={name}
            value={values[i]}
            min={min}
            max={max}
            step={step}
            onChange={(e) => {
              pick(-1)
              adjust(values.map((x, j) => (j === i ? +e.target.value : x)))
            }}
          />
        </label>
      ))}
      <button className="btn primary wide" onClick={() => run(values, presets[selection]?.[2] ?? 0)}>
        <Play size={14} />
        Run Simulation
      </button>
      {values.some((v, i) => v !== shocks[i]) && (
        <small>Pending inputs · results show the last run or baseline.</small>
      )}
      <button className="link foot" onClick={() => set({ dialog: 'Model assumptions' })}>
        Assumptions &amp; sensitivities →
      </button>
    </>
  )
}
function Allocation() {
  const { weights, focusAsset } = useApp(),
    [name, title] = useState('Core'),
    [saved, save] = useState<Record<string, number[]>>(() =>
      JSON.parse(localStorage.auroraPortfolios || '{}'),
    )
  const update = (i: number, x: number) =>
    set({ weights: allocate(weights, i, x), focusAsset: x ? i : -1 })
  return (
    <>
      <h3>
        Allocation <span className="gold">100%</span>
        <button
          className="gold"
          onClick={() => document.querySelector('#mixes')?.scrollIntoView({ block: 'nearest' })}
        >
          Save &amp; compare ↓
        </button>
      </h3>
      {assets.map(
        (name, i) =>
          weights[i] > 0 && (
            <div key={i} className={'slider ' + (focusAsset === i ? 'gold' : '')}>
              <button onClick={() => set({ focusAsset: i })}>{name}</button>
              <b>{weights[i]}%</b>
              <button aria-label={'Remove ' + name} onClick={() => update(i, 0)}>
                <X size={12} />
              </button>
              <input
                type="range"
                aria-label={name}
                value={weights[i]}
                min="1"
                max="100"
                onChange={(e) => update(i, +e.target.value)}
              />
            </div>
          ),
      )}
      {weights.includes(0) && (
        <select
          value=""
          aria-label="Add asset"
          className="wide"
          onChange={(e) => update(+e.target.value, 5)}
        >
          <option disabled value="">
            + Add asset
          </option>
          {assets.map(
            (n, i) =>
              !weights[i] && (
                <option key={i} value={i}>
                  {n}
                </option>
              ),
          )}
        </select>
      )}
      <button
        className="btn wide"
        onClick={() => set({ weights: normalize(weights.map((x) => Number(x > 0))) })}
      >
        Rebalance · equal weight
      </button>
      <div id="mixes" className="row">
        <input
          className="grow"
          aria-label="Portfolio name"
          value={name}
          onChange={(e) => title(e.target.value)}
          maxLength={24}
        />
        <button
          className="btn"
          disabled={!name.trim()}
          onClick={() => {
            const copies = { ...saved, [name.trim()]: weights }
            save(copies)
            localStorage.auroraPortfolios = JSON.stringify(copies)
            notify('Portfolio saved on this device')
          }}
        >
          Save
        </button>
      </div>
      <small>Saved on this browser. Choose a mix to compare.</small>
      {Object.entries(saved).map(([key, w]) => (
        <details key={key} className="mix">
          <summary>{key}</summary>
          <Compare current={weights} saved={w} />
          <div className="row">
            <button className="btn grow" onClick={() => set({ weights: w, focusAsset: -1 })}>
              Load mix
            </button>
            <button
              className="btn"
              onClick={() => {
                const copies = { ...saved }
                delete copies[key]
                save(copies)
                localStorage.auroraPortfolios = JSON.stringify(copies)
              }}
            >
              Delete
            </button>
          </div>
        </details>
      ))}
    </>
  )
}
function Compare({ current, saved }: { current: number[]; saved: number[] }) {
  const rows = [current, saved].map((w) => {
    const m = metrics(w)
    return [pc(m.ret), fmt(100 * m.vol) + '%', fmt(m.sharpe), ...w.map((v) => v + '%')]
  })
  return (
    <table className="comparisonTable">
      <thead>
        <tr>
          <th>1 year</th>
          <th>Current</th>
          <th>Saved</th>
        </tr>
      </thead>
      <tbody>
        {['Return', 'Volatility', 'Sharpe', ...codes].map((label, i) => (
          <tr key={label} className={rows[0][i] !== rows[1][i] ? 'gold' : ''}>
            <td>{label}</td>
            <td>{rows[0][i]}</td>
            <td>{rows[1][i]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
function Regions({ shocks }: { shocks: number[] }) {
  return (
    <div className="regional">
      <small>
        Illustrative baskets · shock P&amp;L. Select a country to fly there. Expand the arrow to inspect
        weights.
      </small>
      {regionalMoves(shocks).map(({ country, change, lat, lon, composition }) => (
        <div className="region" key={country}>
          <button
            className="pair"
            onClick={() => {
              set({ countries: [], auto: false })
              aim(lat, lon, 1.07)
            }}
          >
            {country}
            <b className={change < 0 ? 'down' : change ? 'up' : ''}>{pc(change)}</b>
          </button>
          <details>
            <summary aria-label={country + ' weights'} />
            <small>{composition}</small>
          </details>
        </div>
      ))}
    </div>
  )
}
const efficient = frontier(),
  best = efficient.reduce((a, b) => (a.sharpe > b.sharpe ? a : b))
export function Model() {
  const { shocks, weights } = useApp()
  const cost = capm(1.1, rf + shocks[0] / 10000),
    discount = wacc(cost, 0.045 + shocks[0] / 10000, 0.3, 0.25)
  return (
    <>
      <p>
        Illustrative Scenario / Educational Use. One-year USD, long-only, constant mix. No fees, FX
        hedges, liquidity constraints or forecasts.
      </p>
      <h4>Regional overlays and risk</h4>
      <p>
        Each market uses a hypothetical 100% mix of the assets below. Impact is the sum of each weight
        times the asset shock. The Regions tab lists every weight. Red indicates losses and green gains.
        Uncoloured areas have no profile or no change. The teaching risk score adds two points per
        percentage point of downside to the VIX proxy score, capped at 100.
      </p>
      <h4>Illustrative company</h4>
      <p>
        CAPM {pc(cost)} with β 1.1, market premium 5.5%, risk-free rate 3% + shock. WACC {pc(discount)}{' '}
        with debt share 30%, debt cost 4.5% + shock and 25% tax. DCF enterprise value{' '}
        <strong>${fmt(dcf([10, 11, 12, 13, 14], discount, 0.02))}m</strong> from year-end cash flows of
        $10–14m and 2% perpetual growth.
      </p>
      <h4>One-factor sensitivity</h4>
      <small>Portfolio change with all other inputs set to zero</small>
      {factors.map(([name, unit], i) => {
        const x = [100, 10, 10, 1, 100, 10][i]
        return (
          <div className="pair" key={i}>
            {name} +{x} {unit}
            <b>
              {pc(
                metrics(
                  weights,
                  neutral.map((_, j) => (i === j ? x : 0)),
                ).change,
              )}
            </b>
          </div>
        )
      })}
      <h4>Assumed coefficients · pp</h4>
      <small>
        Same order and shock increments as above. Bonds add −D Δy + ½ C Δy². Government, corporate and
        green bond (D,C) pairs are (6.4,53), (4.8,31), (5.5,40). Full parallel pass-through.
      </small>
      {coeff.map((r, i) => (
        <div className="pair num" key={i}>
          {codes[i]}
          <b>{r.join(' · ')}</b>
        </div>
      ))}
      <p>
        Base annual mean and volatility in %. Volatility shock multiplies portfolio σ. Each month uses
        independent normal log returns. VaR and CVaR are signed one-year loss quantile and mean of worst
        5%. Positive numbers indicate loss. Drawdown is the median maximum loss from peak across
        simulated monthly paths.
      </p>
      {assets.map((a, i) => (
        <div className="pair" key={i}>
          {a}
          <b>
            {fmt(mu[i] * 100)} / {fmt(sigma[i] * 100)}
          </b>
        </div>
      ))}
      <p>
        Factor loadings and sensitivities are synthetic. Normal increments can understate crisis tails.
        Frontier assumes unchanged covariance and no short selling.
      </p>
    </>
  )
}
function Results({ portfolio }: { portfolio: boolean }) {
  const { weights, shocks, runs, shock, focusAsset, vix } = useApp()
  const input = portfolio ? neutral : shocks
  const [view, tab] = useState(portfolio ? 'Frontier' : 'Impact')
  const [rerun, repeat] = useState(0)
  const [res, update] = useState<Result | null>(null)
  const [pending, wait] = useState(false)
  const base = useMemo(() => metrics(weights), [weights]),
    m = metrics(weights, input)
  useEffect(() => {
    const worker = new Worker(new URL('../finance/worker.ts', import.meta.url), { type: 'module' })
    wait(true)
    worker.onmessage = ({ data }) => {
      update(data)
      wait(false)
    }
    const id = setTimeout(() => worker.postMessage({ weights, shocks: input, count: runs }), 90)
    return () => {
      clearTimeout(id)
      worker.terminate()
    }
  }, [weights, input, runs, shock, rerun])
  const active = focusAsset >= 0 ? focusAsset : weights.indexOf(Math.max(...weights))
  return (
    <>
      <h3>{portfolio ? 'Portfolio risk' : 'Impact analysis'}</h3>
      <h2 className={m.ret < 0 ? 'down' : 'gold'}>{pc(m.ret)}</h2>
      <small>Expected return · 1 year</small>
      {!portfolio && (
        <>
          <div className="pair">
            Shock P&amp;L · $100k
            <b className={m.change < 0 ? 'down' : 'up'}>
              {m.change < 0 ? '−' : '+'}${fmt(Math.abs(m.change * 1e5), 0)}
            </b>
          </div>
          <div className="pair">
            Risk index<b>{stressScore(vix, m.change)} / 100</b>
          </div>
          <small>
            Base {pc(base.ret)} → {pc(m.ret)}.{' '}
            {input.some(Boolean)
              ? 'Lowest impact · ' + assets[m.move.indexOf(Math.min(...m.move))]
              : 'Run a scenario to apply shocks.'}
          </small>
        </>
      )}
      {portfolio && (
        <div className="pair">
          {assets[active]}
          <b>
            {fmt(mu[active] * 100, 1)}% / {fmt(sigma[active] * 100, 1)}%
          </b>
        </div>
      )}
      <div className="pair">
        Annual volatility<b>{fmt(m.vol * 100)}%</b>
      </div>
      <div className="pair">
        Sharpe ratio<b>{fmt(m.sharpe)}</b>
      </div>
      <div className="tabs mini">
        {[
          portfolio ? 'Frontier' : 'Impact',
          'Paths',
          'Returns',
          'Risk',
          ...(portfolio ? [] : ['Regions']),
        ].map((v) => (
          <button key={v} aria-pressed={view === v} onClick={() => tab(v)}>
            {v}
          </button>
        ))}
      </div>
      {view === 'Regions' && <Regions shocks={shocks} />}
      {view === 'Impact' && (
        <>
          <small>Asset price change · %</small>
          <Bars names={codes} values={m.move.map((x) => 100 * x)} height={145} />
        </>
      )}
      {view === 'Frontier' && (
        <>
          <small>σ / expected return % · current in blue</small>
          <Chart
            height={150}
            option={{
              xAxis: { type: 'value', scale: true },
              series: [
                {
                  type: 'line',
                  showSymbol: false,
                  data: efficient.map((m) => [+(m.vol * 100).toFixed(3), +(m.ret * 100).toFixed(3)]),
                },
                { type: 'scatter', data: [[m.vol * 100, m.ret * 100]] },
              ],
            }}
          />
          {[
            [efficient[0], 'Min variance'],
            [best, 'Max Sharpe'],
          ].map(([a, n]) => {
            const v = a as typeof m
            return (
              <button
                key={String(n)}
                title="Apply rounded allocation"
                className="pair gold"
                onClick={() => set({ weights: normalize(v.weights) })}
              >
                {String(n)}
                <b>
                  {fmt(v.vol * 100, 1)} / {fmt(v.ret * 100, 1)} ↗
                </b>
              </button>
            )
          })}
        </>
      )}
      {view === 'Risk' && (
        <>
          <small>Contribution to variance · %</small>
          <Bars names={codes} values={m.contribution.map((v) => v * 100)} height={160} />
        </>
      )}
      {res && !pending && (
        <>
          {view === 'Paths' && (
            <Chart
              height={165}
              option={{
                xAxis: { type: 'category', data: res.paths[0].map((_, i) => 'M' + i) },
                series: res.paths.map((p, i) => line('Path ' + (i + 1), p)),
              }}
            />
          )}
          {view === 'Returns' && (
            <Chart
              height={150}
              option={{
                xAxis: { type: 'category', data: res.levels },
                series: [{ type: 'bar', data: res.bins, name: 'Paths' }],
              }}
            />
          )}
          <div className="pair">
            VaR / CVaR · 95%
            <b>
              {fmt(res.var95 * 100, 1)} / {fmt(res.cvar * 100, 1)}%
            </b>
          </div>
          <div className="pair">
            Max drawdown · median<b>{fmt(res.mdd * 100, 1)}%</b>
          </div>
          <small>
            95% prediction interval {pc(res.low)} to {pc(res.high)}
          </small>
        </>
      )}
      <label>
        Monte Carlo
        <select value={runs} onChange={(e) => set({ runs: +e.target.value })}>
          {[1000, 5000, 10000, 25000, 50000, 100000].map((v) => (
            <option key={v} value={v}>
              {fmt(v, 0)}
            </option>
          ))}
        </select>
      </label>
      <button
        className="btn wide"
        onClick={() => {
          tab('Paths')
          repeat((x) => x + 1)
        }}
      >
        {pending ? 'Running…' : 'Run Monte Carlo'}
      </button>
      <button className="link foot" onClick={() => set({ dialog: 'Model assumptions' })}>
        Illustrative Scenario / Educational Use
      </button>
    </>
  )
}
export default function Lab() {
  const portfolio = useApp((s) => s.mod === 6)
  return (
    <>
      <aside className="left">
        <section className="glass scroll">{portfolio ? <Allocation /> : <Scenario />}</section>
      </aside>
      <aside className="right">
        <section className="glass scroll">
          <Results key={String(portfolio)} portfolio={portfolio} />
        </section>
      </aside>
    </>
  )
}
