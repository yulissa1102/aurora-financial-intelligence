import { useState } from 'react'
import { ChartPie, Pause, Play } from 'lucide-react'
import { quotes, fmt, pct } from '../data/markets'
import { navigate, set, useApp } from '../store'
import { metrics } from '../finance/model'

export function PortfolioLink() {
  const portfolio = metrics(useApp((s) => s.weights))
  return (
    <button
      className="portfolioLink"
      onClick={() => navigate(6)}
      title="One-year expected return and volatility · illustrative portfolio"
    >
      <ChartPie size={18} />
      <span>
        Portfolio · 1Y model
        <small className="num">
          <b>{pct(portfolio.ret * 100)}</b> σ {fmt(portfolio.vol * 100)}%
        </small>
      </span>
    </button>
  )
}
export function Tape() {
  const [frozen, freeze] = useState(false)
  const reduced = useApp((s) => s.reduced)
  return (
    <div
      className={'marketTape ' + (frozen ? 'frozen' : '')}
      role="region"
      aria-label="Simulated market snapshot"
    >
      <button
        className="stamp"
        onClick={() => set({ dialog: 'Data sources' })}
        title="Simulated snapshot · 15 Nov 2024 16:00 UTC"
      >
        Simulated <span>15 Nov 24 · 16:00 UTC</span>
      </button>
      <div className="tapeWindow">
        <div className="tapeTrack">
          {(reduced ? [0] : [0, 1]).map((copy) => (
            <div className="reel" key={copy} aria-hidden={copy === 1}>
              {quotes.map(([n, v, d, , digits], i) => (
                <button
                  tabIndex={copy ? -1 : 0}
                  key={i}
                  onClick={() => {
                    navigate(2)
                    set({ asset: i })
                  }}
                >
                  <span>{n}</span>
                  <span className="num">
                    {fmt(v, digits)}
                    {[14, 15, 17, 18].includes(i) ? '%' : ''}
                  </span>
                  <span className={'num ' + (d < 0 ? 'down' : d > 0 ? 'up' : '')}>{pct(d)}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
      {!reduced && (
        <button
          className="stopTape"
          title={frozen ? 'Resume ticker' : 'Pause ticker'}
          onClick={() => freeze(!frozen)}
        >
          {frozen ? <Play size={13} /> : <Pause size={13} />}
        </button>
      )}
    </div>
  )
}
