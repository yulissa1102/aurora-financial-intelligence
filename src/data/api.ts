import { create } from 'zustand'
import { set } from '../store'
export type Status = 'LIVE' | 'DELAYED' | 'HISTORICAL' | 'SIMULATED' | 'CACHED' | 'UNAVAILABLE'
export interface Dataset {
  source: string
  timestamp: string
  frequency: string
  unit: string
  currency: string
  geographicLevel: string
  dataStatus: Status
  lastUpdated: string
  methodology: string
  series: [string, number, string?][]
  url?: string
}
export const feeds = create<{ fx?: Dataset; gdp?: Dataset; loading: boolean }>(() => ({
  loading: false,
}))
export const demo = (
  source: string,
  unit: string,
  frequency: string,
  geographicLevel: string,
  methodology: string,
  currency = 'USD',
): Dataset => ({
  source,
  timestamp: '2024-11-15T16:00:00Z',
  frequency,
  unit,
  currency,
  geographicLevel,
  dataStatus: 'SIMULATED',
  lastUpdated: '2024-11-15T16:00:00Z',
  methodology,
  series: [],
})
export const catalog = [
  demo(
    'AURORA · quote fixtures',
    'index points, %, local prices or pair units',
    'snapshot',
    'market',
    'Illustrative prices and changes. Sparklines use synthetic samples.',
    'Mixed',
  ),
  demo(
    'AURORA · corridors',
    'USD billion',
    'annual equivalent',
    'city',
    'Illustrative gross directed flows. Width encodes volume and speed encodes change.',
  ),
  demo(
    'AURORA · event windows',
    'normalised return',
    'calendar day',
    'global',
    'Synthetic event paths. Only annotated dates are historical.',
    'N/A',
  ),
  demo(
    'AURORA · allocation model',
    'decimal total return',
    'one year',
    'asset class',
    'Seeded lognormal constant-mix approximation',
  ),
  demo(
    'AURORA · climate scenarios',
    'varies by layer',
    'scenario',
    'country',
    'Synthetic country profiles and scenario scaling',
    'Mixed',
  ),
]
export async function refresh() {
  feeds.setState({ loading: true })
  try {
    const res = await fetch('/api/data', { signal: AbortSignal.timeout(12000) })
    if (!res.ok) throw Error()
    const data = await res.json()
    for (const k of ['gdp', 'fx']) {
      if (data[k]?.series?.length) localStorage.setItem(k, JSON.stringify(data[k]))
    }
    feeds.setState(data)
  } catch {}
  for (const k of ['fx', 'gdp'] as const) {
    const memory = localStorage.getItem(k)
    if (memory && (!feeds.getState()[k]?.series?.length || !navigator.onLine))
      feeds.setState({ [k]: { ...JSON.parse(memory), dataStatus: 'CACHED' } })
  }
  set({ real: !!(feeds.getState().fx?.series.length || feeds.getState().gdp?.series.length) })
  feeds.setState({ loading: false })
}
