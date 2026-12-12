import { catalog, feeds, refresh } from '../data/api'
import { useApp, set } from '../store'
export function Sources() {
  const { fx, gdp, loading } = feeds()
  const real = useApp((s) => s.real)
  return (
    <>
      <p>
        Demo runs offline. Real data mode adds historical observations where available. Other views stay
        simulated.
      </p>
      <div className="row">
        <button className="btn" aria-pressed={!real} onClick={() => set({ real: false })}>
          Demo mode
        </button>
        <button className="btn" disabled={loading} onClick={refresh}>
          {loading ? 'Fetching…' : real ? 'Refresh official data' : 'Real data mode'}
        </button>
      </div>
      {!loading && fx && !real && (
        <p>Demo active. If remote data is unavailable, try again with the backend online.</p>
      )}
      {[fx, gdp, ...catalog].map(
        (d) =>
          d && (
            <details key={d.source}>
              <summary>
                {d.source} · {d.dataStatus}
              </summary>
              <p>{d.methodology}</p>
              <small>
                {[d.timestamp, d.frequency, d.unit, d.currency, d.geographicLevel]
                  .filter(Boolean)
                  .join(' · ')}
                <br />
                Updated {d.lastUpdated || '—'}
              </small>
              {d.url && (
                <p>
                  <a href={d.url} target="_blank" rel="noreferrer">
                    Source ↗
                  </a>{' '}
                  · {d.series.length} observations
                </p>
              )}
              {d.series.length > 0 && (
                <div className="scroll" style={{ maxHeight: 165 }}>
                  {d.series
                    .slice()
                    .reverse()
                    .map(([t, v, c], i) => (
                      <div className="pair" key={i}>
                        {t} {c}
                        <b>{v.toLocaleString('en-US', { maximumFractionDigits: 6 })}</b>
                      </div>
                    ))}
                </div>
              )}
            </details>
          ),
      )}
      <p>
        Maps derived from NASA Earth Observatory Black Marble 2016 and Blue Marble July 2004. Boundaries
        from Natural Earth. No endorsement implied.
      </p>
    </>
  )
}
export function Method() {
  return (
    <>
      <h4>Risk and sentiment</h4>
      <p>
        Risk = min(100, round(2.6 × VIX)). Low below 35, moderate below 60, elevated below 80. Sentiment
        counts advancing equity benchmarks. Scenario Lab adds two risk points per percentage point of
        portfolio downside, capped at 100. These are educational heuristics.
      </p>
      <h4>Networks and sessions</h4>
      <p>
        Node area approximates gross connected volume. Paths indicate direction, size and change in
        illustrative annual capital flows. Business hours use local time zones and weekday rules, without
        exchange holidays.
      </p>
      <h4>Market history</h4>
      <p>
        Seeded returns with an independent and a shared shock drive synthetic bars. Comparison starts at
        0%. The 1D path is constrained to the displayed percentage change. Heatmap shows Pearson
        correlations of returns. Replay applies stylised stress curves around documented milestones. No
        observed prices are inferred.
      </p>
      <button className="link" onClick={() => set({ dialog: 'Data sources' })}>
        Explore sources →
      </button>
    </>
  )
}
