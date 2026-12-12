import { useApp, set, aim } from '../store'
import { climate, countries, layers, units } from '../data/climate'
import { cities, fmt } from '../data/markets'
import { Bars } from './Chart'
export default function Climate() {
  const { layer, temp, city, countries: chosen } = useApp()
  const c = (city >= 0 ? cities[city].country : chosen[0]) || 'Australia'
  const profile = climate(c, temp)
  const pick = (country: string) => {
    set({ city: -1, countries: [country], auto: false })
    const pos = cities.find((x) => x.country === country)
    if (pos) aim(pos.lat, pos.lon)
    else if (country === 'Brazil') aim(-12, -50)
  }
  return (
    <>
      <aside className="left">
        <section className="glass scroll">
          <h3>Climate Intelligence</h3>
          <div className="tabs mini">
            {[1.5, 2, 3, 4].map((v) => (
              <button key={v} aria-pressed={temp === v} onClick={() => set({ temp: v })}>
                {v}°C
              </button>
            ))}
          </div>
          {layers.map((x, i) => (
            <button
              key={i}
              className="pair"
              aria-pressed={layer === i}
              onClick={() => set({ layer: i })}
            >
              {x}
            </button>
          ))}
          <h4>ESG research</h4>
          {['Yamaha', 'Tesla', 'Philip Morris International'].map((x) => (
            <button className="pair" key={x} onClick={() => set({ dialog: x })}>
              {x} ↗
            </button>
          ))}
          <small>Personal academic cases · Yulissa Zhang</small>
        </section>
      </aside>
      <aside className="right">
        <section className="glass scroll">
          <h3>China &amp; Australia</h3>
          <h4>{layers[layer]}</h4>
          <small>
            Simulated · {units[layer]} · {temp}°C
          </small>
          <Bars
            names={['China', 'Australia']}
            values={['China', 'Australia'].map((x) => climate(x, temp)[layer])}
            height={135}
          />
          <select className="wide" value={c} aria-label="Country" onChange={(e) => pick(e.target.value)}>
            {[...new Set([c, ...countries])].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          {profile.length ? (
            profile.map((x, i) => (
              <div className="pair" key={i}>
                {layers[i]}
                <b>
                  {fmt(x, 1)} {units[i]}
                </b>
              </div>
            ))
          ) : (
            <p>No illustrative profile available.</p>
          )}
          <p>
            {c === 'China'
              ? 'Power, heavy industry and transport'
              : c === 'Australia'
                ? 'Mining, power and agriculture'
                : 'Power and transport'}{' '}
            · sectors to investigate.
          </p>
          <small>
            Renewables vs other energy. Uncoloured markets have no profile. All exposures are teaching
            assumptions, independent of NGFS.
          </small>
        </section>
      </aside>
    </>
  )
}
export function Case({ name }: { name: string }) {
  return (
    <>
      <h2 className="gold">{name === 'Philip Morris International' ? 'Exclude' : 'Invest & Engage'}</h2>
      <p>Personal academic case view · Yulissa Zhang. No current investment recommendation.</p>
      {[
        'ESG screening',
        'SASB materiality',
        'Environmental risk',
        'Social risk',
        'Governance risk',
        'Engagement strategy',
        'Investment rationale',
      ].map((x) => (
        <div className="pair" key={x}>
          {x}
          <b>Pending</b>
        </div>
      ))}
      <small>Original research notes and scores have not been supplied.</small>
    </>
  )
}
