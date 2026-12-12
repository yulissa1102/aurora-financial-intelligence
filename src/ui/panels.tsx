import { series } from '../finance/series'
import { cityFlows } from '../finance/flows'
import { useMemo } from 'react'
import {
  Activity,
  ArrowUpRight,
  ChartNoAxesCombined,
  ChevronUp,
  Globe2,
  Sparkles,
  X,
  MoveRight,
  TrendingUp,
} from 'lucide-react'
import {
  quotes,
  random,
  fmt,
  pct,
  session,
  flowTypes,
  colors,
  cities,
  flows,
  riskScore,
  localTime,
} from '../data/markets'
import { useApp, set, navigate, selectCity } from '../store'
export const icon = { size: 17, strokeWidth: 1.6 }
export function Spark({ id, delta }: { id: number; delta: number }) {
  const { line, fill } = useMemo(() => {
    const rng = random(742 + id * 333)
    let v = 0
    const values = quotes[id]
      ? series(id, 0).rows.map((row) => row.close)
      : Array.from({ length: 44 }, (_, i) => {
          v = v * 0.76 + (rng() - 0.5) * 11
          return v + i * Math.sign(delta) * 0.39 + Math.sin(i * 0.31 + id) * 4
        })
    const lo = Math.min(...values),
      span = Math.max(...values) - lo
    const line =
      'M' +
      values
        .map((y, i) => [(i * 64.5) / (values.length - 1), 23 - ((y - lo) / span) * 20].join(','))
        .join(' L')
    return { line, fill: line + 'L64.5,27H0Z' }
  }, [id, delta])
  return (
    <svg viewBox="0 0 65 27" className="spark" preserveAspectRatio="none">
      <defs>
        <linearGradient id={'sp' + id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".3" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path fill={'url(#sp' + id + ')'} d={fill} />
      <path fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" d={line} />
    </svg>
  )
}
export function MarketList({ fx = false }: { fx?: boolean }) {
  return (
    <section className="marketList">
      <h3>
        {fx ? <Globe2 {...icon} /> : <ChartNoAxesCombined {...icon} />}
        {fx ? 'Forex & Commodities' : 'Global Markets'}
        <button
          aria-label={'Collapse ' + (fx ? 'forex' : 'markets')}
          onClick={(e) => e.currentTarget.closest('section')?.classList.toggle('folded')}
        >
          <ChevronUp size={15} />
        </button>
      </h3>
      <div>
        {quotes.slice(fx ? 7 : 0, fx ? 14 : 7).map(([name, num, delta, code, d], j) => {
          const id = j + (fx ? 7 : 0)
          const open = fx ? session(0) || session(2) || session(1) : session([0, 0, 1, 2, 3, 5, 6][j])
          return (
            <button
              className="quote"
              data-session={open ? 'open' : 'closed'}
              key={id}
              title={(open ? 'Open' : 'Closed') + ' · approximate session · simulated quote'}
              onClick={() => {
                navigate(2)
                set({ asset: id })
              }}
            >
              <span className="name">
                {!fx && <i className={'flag ' + code} />} {name}
              </span>
              <span className="num">{fmt(num, d)}</span>
              <span className={delta > 0 ? 'up' : 'down'}>
                <Spark id={id} delta={delta} />
                {pct(delta)}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
export function Gauge({ score }: { score: number }) {
  const angle = (i: number) => ((-202 + i * 2.24) * Math.PI) / 180
  const color = (i: number) => (i < 40 ? '#49cba6' : i < 65 ? '#e9c680' : i < 80 ? '#e79260' : '#f16a78')
  const pt = (i: number, r: number) => ({
    x: 120 + r * Math.cos(angle(i)),
    y: 106 + r * Math.sin(angle(i)),
  })
  return (
    <div className="gauge">
      <svg viewBox="0 0 240 153">
        {Array.from({ length: 81 }, (_, j) => {
          const i = j * 1.25,
            a = pt(i, 89),
            b = pt(i, 101)
          return (
            <line
              key={j}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={color(i)}
              opacity={i <= score ? 1 : 0.55}
              strokeWidth="2.9"
            />
          )
        })}
        <path d="M43 137 A83 83 0 1 1 197 137" fill="none" stroke="#fff" strokeOpacity=".13" />
        <circle
          cx={pt(score, 95).x}
          cy={pt(score, 95).y}
          r="5.4"
          fill={color(score)}
          stroke="#fff"
          strokeWidth="2"
          style={{ filter: 'drop-shadow(0 0 6px ' + color(score) + ')' }}
        />
        <text x="120" y="92" textAnchor="middle" fontSize="52" fill="currentColor" fontWeight="450">
          {score}
        </text>
        <text x="120" y="118" textAnchor="middle" fontSize="14" letterSpacing="1" fill={color(score)}>
          {score < 35 ? 'Low' : score < 60 ? 'Moderate' : score < 80 ? 'Elevated' : 'Severe'}
        </text>
        <text x="27" y="152" fill="#94a4b8" fontSize="11">
          0
        </text>
        <text x="198" y="152" fill="#94a4b8" fontSize="11">
          100
        </text>
      </svg>
    </div>
  )
}
export function Risk() {
  const vix = useApp((s) => s.vix)
  return (
    <section className="glass risk">
      <h3>
        <Activity {...icon} />
        Global Risk Index
        <button title="Risk methodology" onClick={() => set({ dialog: 'Methodology' })}>
          <ArrowUpRight size={15} />
        </button>
      </h3>
      <Gauge score={riskScore(vix)} />
      <div className="pair">
        Volatility <small>VIX</small>
        <b className="num">{fmt(vix)}</b>
        <span className="up small">−3.18%</span>
      </div>
      <div className="pair">
        Market sentiment
        <b className="up">
          <TrendingUp size={14} />{' '}
          {quotes.slice(0, 7).filter((q) => q[2] > 0).length > 3 ? 'Bullish' : 'Bearish'}
        </b>
      </div>
    </section>
  )
}
export function Brief({ full = false }: { full?: boolean }) {
  return (
    <section className={full ? '' : 'glass brief'}>
      {!full && (
        <h3>
          <Sparkles {...icon} />
          AI Market Briefing
        </h3>
      )}
      <p>
        Equities are broadly higher, led by the <strong>NASDAQ</strong> ({pct(quotes[1][2])}) and{' '}
        <strong>Nikkei 225</strong> ({pct(quotes[5][2])}). Gold gains {fmt(quotes[11][2])}% as Brent
        crude retreats.
      </p>
      {full ? (
        <>
          <p>
            {quotes.slice(0, 7).filter((q) => q[2] > 0).length} of 7 equity benchmarks advanced. Hong
            Kong trails Shanghai by {fmt(quotes[3][2] - quotes[4][2])} percentage points. AUD/USD is down{' '}
            {fmt(-quotes[8][2])}%.
          </p>
          <p>
            VIX at {fmt(quotes[16][1])} implies a one-day move of roughly{' '}
            {fmt(quotes[16][1] / Math.sqrt(252))}% under square-root-of-time scaling. The risk gauge uses
            a simulation heuristic.
          </p>
          <small>Local template · simulated closing snapshot · educational use</small>
        </>
      ) : (
        <button className="link" onClick={() => set({ dialog: 'Market briefing' })}>
          Read full briefing <MoveRight size={16} />
        </button>
      )}
    </section>
  )
}
export function CityPanel() {
  const { city, peer, kind: getKind } = useApp()
  const c = cities[city],
    d = cities[peer]
  const summary = cityFlows(city, getKind)
  const { rows } = cityFlows(city, getKind, peer)
  return (
    <section className="glass scroll cityPanel">
      <h3>
        Financial centre
        <button title="Close city" onClick={() => set({ city: -1, peer: -1 })}>
          <X {...icon} />
        </button>
      </h3>
      <div className="row cityHead">
        <h2>{c.name}</h2>
        <small>
          {localTime(c.tz)} · {session(city) ? 'Open' : 'Closed'}*
        </small>
      </div>
      <small>
        {c.country} · {quotes[c.asset][0]} proxy {fmt(quotes[c.asset][1], quotes[c.asset][4])}
      </small>
      <h4>Annual flows · USD bn · simulated</h4>
      {summary.gross > 0 ? (
        <>
          <div className="flowTotals">
            {['Inflow', 'Outflow', 'Net'].map((name, i) => (
              <div key={name}>
                {name}
                <b
                  className={
                    'num ' + (i === 0 ? 'ice' : i === 1 ? 'gold' : summary.net < 0 ? 'down' : 'up')
                  }
                >
                  {i === 2 && summary.net > 0 ? '+' : ''}
                  {[summary.inbound, summary.outbound, summary.net][i]}
                </b>
              </div>
            ))}
          </div>
          <div className="flowMeter">
            <i style={{ width: (summary.inbound / summary.gross) * 100 + '%' }} />
          </div>
          <div className="pair">
            Gross flow<b>${summary.gross}B</b>
          </div>
          <details className="exposureNotes">
            <summary>Concentration risk · {fmt(100 * summary.concentration, 1)}%</summary>
            <p>
              {cities[summary.largest].name} accounts for {fmt(100 * summary.concentration, 1)}% of gross
              flows. Net {summary.net < 0 ? 'outflows' : 'inflows'} equal{' '}
              {fmt(Math.abs(summary.imbalance) * 100, 1)}% of gross volume. These ratios measure
              dependence on the sampled corridors.
            </p>
          </details>
        </>
      ) : (
        <p>No flows for this category.</p>
      )}
      <label>
        Compare with
        <select value={peer} onChange={(e) => set({ peer: +e.target.value })}>
          <option value={-1}>Choose a city</option>
          {cities
            .filter((x) => x !== c)
            .map((x) => (
              <option value={x.id} key={x.id}>
                {x.name}
              </option>
            ))}
        </select>
      </label>
      {d && (
        <div className="comparison">
          {[c, d].map((x) => {
            const m = cityFlows(x.id, getKind)
            return (
              <div key={x.id} className="pair">
                {x.name}
                <b>
                  In {m.inbound} · Out {m.outbound} · Net {m.net}
                </b>
              </div>
            )
          })}
        </div>
      )}
      <h4>{d ? 'Bilateral' : 'Capital flows'} · simulated</h4>
      {d && rows.length > 0 && (
        <div className="pair">
          Net to {d.name}
          <b>
            {fmt(
              rows.reduce((net, f) => net + (f.to === peer ? 1 : -1) * f.value, 0),
              0,
            )}{' '}
            USD bn
          </b>
        </div>
      )}
      {rows.map((f, i) => (
        <div key={i} className="pair" title={flowTypes[f.type]}>
          <i className="dot" style={{ color: colors[f.type] }} />
          {cities[f.from].name} → {cities[f.to].name}
          <b>${f.value}B</b>
        </div>
      ))}
      {!rows.length && <p>No direct route in the current sample or filter.</p>}
      <small>
        * Local business hours, excluding holiday adjustments. Illustrative annual USD flows.
      </small>
    </section>
  )
}
export function NetworkPanel() {
  const { kind } = useApp()
  return (
    <section className="glass scroll">
      <h3>Capital flows</h3>
      <p>Simulated · annual USD billions</p>
      <div className="stack">
        {['All routes', ...flowTypes].map((v, i) => (
          <button
            className={'pair ' + (kind === i - 1 ? 'gold' : '')}
            key={v}
            onClick={() => set({ kind: i - 1 })}
          >
            <i className="dot" style={{ color: colors[i - 1] }} />
            {v}
            <b>{flows.filter((f) => !i || f.type === i - 1).length}</b>
          </button>
        ))}
      </div>
      <h4>Financial centres</h4>
      {cities.map((c) => (
        <button key={c.id} className="pair" onClick={() => selectCity(c.id)}>
          {c.name}
          <b>${cityFlows(c.id, kind).gross}B</b>
        </button>
      ))}
    </section>
  )
}
