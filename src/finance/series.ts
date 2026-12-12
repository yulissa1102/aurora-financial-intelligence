import { quotes, random } from '../data/markets'
export const ranges = ['1D', '1W', '1M', '3M', '1Y', '5Y', 'MAX']
const counts = [79, 6, 22, 66, 252, 1260, 2520]
export const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
export function correlation(a: number[], b: number[]) {
  const m = mean(a),
    n = mean(b)
  const prod = a.reduce((s, x, i) => s + (x - m) * (b[i] - n), 0)
  return (
    prod /
      Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) * b.reduce((s, x) => s + (x - n) ** 2, 0)) || 0
  )
}
export function series(id: number, range: number) {
  const [name, value, delta, , d] = quotes[id],
    n = counts[range],
    rng = random(12 + id * 23 + Number(!range)),
    common = random(333)
  const date = new Date('2024-11-15T16:00:00Z')
  let end = value
  const rows = []
  for (let i = 0; i < n; i++) {
    const rate =
      range && i === 0
        ? delta / 100
        : ((rng() - 0.5) * 0.025 + (common() - 0.5) * (id === 16 ? -0.065 : 0.024) + 0.00018) *
          (range ? 1 : 0.097)
    const open = end / (1 + rate)
    const spread = rng() * end * (range ? 0.007 : 0.0006)
    const label = date.toISOString().slice(...((range ? [0, 10] : [11, 16]) as [number, number]))
    rows.unshift({
      label,
      close: end,
      ohlc: [open, end, Math.min(open, end) - spread, Math.max(open, end) + spread].map(
        (v) => +v.toFixed(d + 1),
      ),
      rate,
    })
    end = open
    if (!range) date.setUTCMinutes(date.getUTCMinutes() - 5)
    else
      do {
        date.setUTCDate(date.getUTCDate() - 1)
      } while ([6, 0].includes(date.getUTCDay()))
  }
  if (!range) {
    // Bridge the seeded path between the reference close and the displayed last price.
    const reference = value / (1 + delta / 100)
    const scale = reference / rows[0].close
    let prior = reference
    rows.forEach((row, i) => {
      const halfSpread = Math.max(0, row.ohlc[3] - Math.max(row.ohlc[0], row.ohlc[1]))
      row.close *= Math.pow(scale, 1 - i / (n - 1))
      row.rate = row.close / prior - 1
      row.ohlc = [
        prior,
        row.close,
        Math.min(prior, row.close) - halfSpread,
        Math.max(prior, row.close) + halfSpread,
      ].map((v) => +v.toFixed(d + 1))
      prior = row.close
    })
  }
  return { name, rows }
}
export function download(name: string, text: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
