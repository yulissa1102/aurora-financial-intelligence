import { timeline } from '../data/timeline'
import { useEffect, useState } from 'react'
import { Pause, Play, Rewind, FastForward, X } from 'lucide-react'
import { cities, fmt, pct } from '../data/markets'
import { useApp, set, aim, navigate } from '../store'
import { Chart, line } from './Chart'
export const events = [
  [
    'Global Financial Crisis',
    '2008-09-15',
    'Lehman Brothers files for bankruptcy.',
    0,
    1,
    'https://www.federalreservehistory.org/essays/support-for-specific-institutions',
  ],
  [
    'Brexit Referendum',
    '2016-06-23',
    'The UK holds its EU membership referendum.',
    1,
    0.43,
    'https://erskinemay.parliament.uk/section/16733/the-referendum-and-its-result',
  ],
  [
    'COVID-19 Market Crash',
    '2020-03-15',
    'The Federal Reserve announces emergency easing.',
    0,
    1.13,
    'https://www.federalreserve.gov/newsevents/pressreleases/monetary20200315a1.htm',
  ],
  [
    'Federal Reserve Tightening',
    '2022-03-16',
    'The FOMC announces a higher target range.',
    0,
    0.55,
    'https://www.federalreserve.gov/newsevents/pressreleases/monetary20220316a.htm',
  ],
  [
    'Silicon Valley Bank Collapse',
    '2023-03-10',
    'California closes Silicon Valley Bank.',
    13,
    0.38,
    'https://www.fdic.gov/about/financial-reports/reports/2023annualreport/2023-arfinal.pdf#page=9',
  ],
  [
    'Yen Carry Trade Unwind',
    '2024-08-05',
    'Carry trade unwinding coincides with a global sell-off.',
    5,
    0.59,
    'https://www.bis.org/publications/qr-202409/carry-off-carry-on',
  ],
] as const
export default function History() {
  const { event, pause } = useApp()
  const [day, seek] = useState(0),
    [speed, rate] = useState(1),
    [dir, reverse] = useState(1)
  const [name, date, news, id, scale, url] = events[event]
  const stamp = (i: number) =>
    new Date(Date.parse(date) + (i - 14) * 86400000).toISOString().slice(0, 10)
  const milestones = timeline(event, news, url)
  const current = milestones.filter(([offset]) => day >= 14 + offset).at(-1)
  const path = Array.from(
    { length: 43 },
    (_, i) =>
      scale *
      (0.13 * (1 - Math.cos(i * 0.46)) + 0.71 * Math.exp(-(((i - 17) / 7) ** 2)) + (0.22 * i) / 42),
  )
  const stress = path[day],
    vix = 15 + stress * 48
  const eq = path.map((x) => -24 * x)
  const dd = (100 + eq[day]) / Math.max(100, ...eq.slice(0, day + 1).map((v) => 100 + v)) - 1
  useEffect(() => {
    seek(0)
    reverse(1)
    set({ pause: false, auto: false })
    aim(cities[id].lat, cities[id].lon, 0.81)
  }, [event])
  useEffect(() => {
    set({ stress: Math.min(1, stress), origin: id, vix })
  }, [stress, id])
  useEffect(() => {
    if (pause) return
    const timer = setInterval(() => seek((n) => Math.min(42, Math.max(0, n + dir))), 1000 / speed)
    return () => clearInterval(timer)
  }, [dir, pause, speed])
  useEffect(() => {
    if ((day === 42 && dir === 1) || (day === 0 && dir === -1)) set({ pause: true })
  }, [day, dir])
  return (
    <>
      <aside className="left history">
        <section className="glass scroll">
          <h3>Time machine</h3>
          {events.map(([title, d], i) => (
            <button
              className={'event ' + (event === i ? 'gold' : '')}
              key={d}
              onClick={() => {
                set({ event: i, pause: false })
                seek(0)
                reverse(1)
              }}
            >
              <b>{d.slice(0, 4)}</b>
              {title}
            </button>
          ))}
          <h4>News timeline</h4>
          {milestones.map(([offset, title, source]) => (
            <div key={offset} className={'newsEntry ' + (current?.[0] === offset ? 'active' : '')}>
              <button title={'Jump to ' + stamp(offset + 14)} onClick={() => seek(offset + 14)}>
                <b>{stamp(offset + 14).slice(5)}</b>
                <span>{title}</span>
              </button>
              <a href={source} target="_blank" rel="noreferrer" title="Original source">
                ↗
              </a>
            </div>
          ))}
        </section>
      </aside>
      <aside className="right history">
        <section className="glass scroll">
          <h3>Simulated impact</h3>
          {Object.entries({
            VIX: fmt(vix),
            'S&P 500': pct(eq[day]),
            'Nikkei 225': pct(eq[day] * (event === 5 ? 1.45 : 0.92)),
            Gold: pct(7 * stress),
            'US 10Y': fmt(3 + stress * (event === 3 ? 1.25 : -0.8)) + '%',
            Brent: pct(-29 * stress),
            'S&P drawdown': pct(dd * 100),
          }).map(([k, v]) => (
            <div className="pair" key={k}>
              {k}
              <b>{v}</b>
            </div>
          ))}
          <Chart
            height={110}
            option={{
              xAxis: { type: 'category', data: path.map((_, i) => stamp(i)), show: false },
              series: [line('S&P 500 %', eq.slice(0, day + 1), true)],
            }}
          />
        </section>
      </aside>
      <div className="timeline glass">
        <div className="row">
          <b className="gold">{stamp(day)}</b>
          <span>{name}</span>
          <button className="grow keydate" title="Jump to main event" onClick={() => seek(14)}>
            {current ? current[1] : 'Jump to key date'}
          </button>
          <button title="Exit replay" onClick={() => navigate(0)}>
            <X />
          </button>
        </div>
        <div className="row">
          <button
            title="Reverse"
            className={dir < 0 ? 'gold' : ''}
            onClick={() => {
              if (!day) seek(42)
              reverse(-1)
              set({ pause: false })
            }}
          >
            <Rewind />
          </button>
          <button
            title="Play / pause"
            onClick={() => {
              if (day === 42 && dir > 0) seek(0)
              if (day === 0 && dir < 0) seek(42)
              set({ pause: !pause })
            }}
          >
            {pause ? <Play /> : <Pause />}
          </button>
          <button
            title="Forward"
            onClick={() => {
              if (day === 42) seek(0)
              reverse(1)
              set({ pause: false })
            }}
          >
            <FastForward />
          </button>
          <div className="replayScrub grow">
            {milestones.map(([offset, title]) => (
              <button
                className="milestone"
                aria-label={'Seek ' + title}
                title={stamp(14 + offset) + ' · ' + title}
                key={offset}
                style={{ left: ((14 + offset) / 42) * 100 + '%' }}
                onClick={() => seek(14 + offset)}
              />
            ))}
            <input
              aria-label="Replay day"
              className="grow"
              type="range"
              min={0}
              max={42}
              value={day}
              onChange={(e) => seek(+e.target.value)}
            />
          </div>
          <select aria-label="Replay speed" value={speed} onChange={(e) => rate(+e.target.value)}>
            {[0.5, 1, 2, 5, 10].map((x) => (
              <option key={x} value={x}>
                {x}×
              </option>
            ))}
          </select>
        </div>
      </div>
    </>
  )
}
