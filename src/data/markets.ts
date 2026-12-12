export function random(seed = 1701) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export const quotes: [string, number, number, string, number][] = [
  ['S&P 500', 5872.16, 0.82, 'US', 2],
  ['NASDAQ', 18972.42, 1.24, 'US', 2],
  ['FTSE 100', 8238.72, -0.31, 'GB', 2],
  ['CSI 300', 3961.68, 0.56, 'CN', 2],
  ['Hang Seng', 20124.36, -0.64, 'HK', 2],
  ['Nikkei 225', 38920.26, 1.08, 'JP', 2],
  ['ASX 200', 8259.5, 0.37, 'AU', 2],
  ['USD/CNY', 7.2418, 0.14, 'CN', 4],
  ['AUD/USD', 0.6542, -0.28, 'AU', 4],
  ['AUD/CNY', 4.7376, -0.14, 'CN', 4],
  ['EUR/USD', 1.0834, 0.21, 'EU', 4],
  ['Gold', 2648.3, 0.76, 'XAU', 2],
  ['Brent Crude', 73.82, -1.16, 'OIL', 2],
  ['Copper', 4.186, 0.48, 'CU', 3],
  ['US policy rate', 4.5, 0, 'US', 2],
  ['US 10Y', 4.32, -0.48, 'US', 2],
  ['VIX', 16.24, -3.18, 'US', 2],
  ['AU cash rate', 4.35, 0, 'AU', 2],
  ['ECB deposit', 3.25, 0, 'EU', 2],
]
export const fmt = (v: number, d = 2) =>
  v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
export const pct = (v: number) => (v > 0 ? '+' : '') + v.toFixed(2) + '%'
export const markets = [
  'New York',
  'London',
  'Shanghai',
  'Hong Kong',
  'Singapore',
  'Tokyo',
  'Sydney',
  'Melbourne',
  'Dubai',
  'Paris',
  'Frankfurt',
  'Zurich',
  'Toronto',
  'San Francisco',
  'Seoul',
  'Mumbai',
  'Beijing',
  'Shenzhen',
]
const positions: [number, number, string, string, number][] = [
  [40.7128, -74.006, 'United States', 'America/New_York', 0],
  [51.5074, -0.1278, 'United Kingdom', 'Europe/London', 2],
  [31.2304, 121.4737, 'China', 'Asia/Shanghai', 3],
  [22.3193, 114.1694, 'Hong Kong', 'Asia/Hong_Kong', 4],
  [1.3521, 103.8198, 'Singapore', 'Asia/Singapore', 7],
  [35.6762, 139.6503, 'Japan', 'Asia/Tokyo', 5],
  [-33.8688, 151.2093, 'Australia', 'Australia/Sydney', 6],
  [-37.8136, 144.9631, 'Australia', 'Australia/Melbourne', 6],
  [25.2048, 55.2708, 'United Arab Emirates', 'Asia/Dubai', 12],
  [48.8566, 2.3522, 'France', 'Europe/Paris', 10],
  [50.1109, 8.6821, 'Germany', 'Europe/Berlin', 10],
  [47.3769, 8.5417, 'Switzerland', 'Europe/Zurich', 11],
  [43.6532, -79.3832, 'Canada', 'America/Toronto', 0],
  [37.7749, -122.4194, 'United States', 'America/Los_Angeles', 1],
  [37.5665, 126.978, 'South Korea', 'Asia/Seoul', 5],
  [19.076, 72.8777, 'India', 'Asia/Kolkata', 12],
  [39.9042, 116.4074, 'China', 'Asia/Shanghai', 3],
  [22.5431, 114.0579, 'China', 'Asia/Shanghai', 3],
]
export const cities = positions.map(([lat, lon, country, tz, asset], id) => ({
  name: markets[id],
  lat,
  lon,
  country,
  tz,
  asset,
  id,
}))
export function localTime(tz: string, date = new Date(), seconds = false) {
  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: seconds ? '2-digit' : undefined,
    timeZone: tz,
  })
}
export function session(i: number, date = new Date()) {
  const tz = cities[i].tz,
    d = date.toLocaleDateString('en-US', { weekday: 'short', timeZone: tz })
  const t = Number(localTime(tz, date).replace(':', ''))
  const [a, b, c, e] = [
    [930, 1600],
    [800, 1630],
    [930, 1500, 1130, 1300],
    [930, 1600, 1200, 1300],
    [900, 1700, 1200, 1300],
    [900, 1530, 1130, 1230],
    [1000, 1600],
    [1000, 1600],
    [1000, 1500],
    [900, 1730],
    [900, 1730],
    [900, 1730],
    [930, 1600],
    [630, 1300],
    [900, 1530],
    [915, 1530],
    [930, 1500, 1130, 1300],
    [930, 1500, 1130, 1300],
  ][i]
  return !['Sat', 'Sun'].includes(d) && t >= a && t < b && !(t >= c && t < e)
}
export const flowTypes = [
  'Direct investment',
  'Equities',
  'Fixed income',
  'Sustainable finance',
  'Outflow alert',
]
export const colors = ['#ffcb7b', '#73caff', '#b9a0ff', '#4ae6b3', '#ff7780']
export const flows = [
  [1, 2, 0, 68, 12],
  [2, 0, 1, 75, 23],
  [3, 5, 0, 37, 5],
  [2, 4, 1, 28, 14],
  [4, 6, 0, 52, 8],
  [5, 13, 1, 58, 12],
  [6, 5, 1, 31, 16],
  [8, 4, 0, 44, 9],
  [15, 3, 1, 26, 8],
  [4, 1, 1, 49, 16],
  [13, 6, 0, 34, 14],
  [16, 8, 0, 23, 6],
  [2, 6, 3, 20, 10],
  [0, 1, 0, 83, 16],
  [1, 9, 3, 19, 6],
  [10, 0, 2, 52, 9],
  [11, 8, 0, 35, 12],
  [12, 1, 1, 34, 7],
  [0, 13, 2, 25, 10],
  [9, 15, 0, 31, 18],
  [7, 4, 2, 22, 14],
  [14, 13, 0, 25, 15],
  [17, 15, 4, 12, 20],
  [6, 7, 3, 9, 6],
  [0, 8, 0, 51, 6],
  [2, 5, 0, 38, 14],
  [3, 0, 0, 62, 20],
].map(([from, to, type, value, change]) => ({ from, to, type, value, change }))
export const volume = (i: number) =>
  flows.reduce((s, f) => s + (f.from === i || f.to === i ? f.value : 0), 0)
export const riskScore = (vix: number) => Math.min(100, Math.round(vix * 2.6))
