import { random } from '../data/markets'
export const assets = [
  'US Equities',
  'Australian Equities',
  'Chinese Equities',
  'Emerging Markets',
  'Government Bonds',
  'Corporate Bonds',
  'REITs',
  'Gold',
  'Cash',
  'Green Bonds',
]
export const codes = ['US', 'AU', 'CN', 'EM', 'Gov', 'Corp', 'REIT', 'Gold', 'Cash', 'Green']
export const mu = [0.087, 0.079, 0.092, 0.096, 0.042, 0.055, 0.073, 0.052, 0.03, 0.049]
export const sigma = [0.175, 0.19, 0.24, 0.22, 0.063, 0.09, 0.185, 0.145, 0.006, 0.08]
export const rf = 0.03
export const dot = (x: number[], y: number[]) => x.reduce((s, v, i) => s + v * y[i], 0)
const loadings = [
  [0.9, -0.1, 0],
  [0.76, 0.05, 0.38],
  [0.56, 0.1, 0.35],
  [0.78, 0.02, 0.36],
  [-0.1, 0.88, 0],
  [0.32, 0.72, 0.04],
  [0.6, 0.43, 0.1],
  [-0.12, 0.1, 0.53],
  [0, 0.04, 0],
  [0.17, 0.77, 0.04],
]
export const corr = loadings.map((a, i) => loadings.map((b, j) => (i === j ? 1 : dot(a, b))))
export const cov = corr.map((r, i) => r.map((x, j) => x * sigma[i] * sigma[j]))
export const capm = (beta: number, r = rf, premium = 0.055) => r + beta * premium
export const wacc = (equity: number, debtCost: number, debtShare: number, tax: number) =>
  equity * (1 - debtShare) + debtCost * (1 - tax) * debtShare
export function dcf(flows: number[], k: number, g: number) {
  if (k <= g || !flows.length) throw new RangeError('Discount rate must exceed terminal growth')
  return (
    flows.reduce((s, v, i) => s + v / (1 + k) ** (i + 1), 0) +
    (flows.at(-1)! * (1 + g)) / (k - g) / (1 + k) ** flows.length
  )
}
export const bond = (dy: number, duration: number, convexity: number) =>
  -duration * dy + 0.5 * convexity * dy ** 2
export function drawdown(path: number[]) {
  let peak = path[0],
    loss = 0
  for (const v of path) {
    peak = Math.max(peak, v)
    loss = Math.max(loss, 1 - v / peak)
  }
  return loss
}
export function normalize(raw: number[], total = 100) {
  const x = raw.map((v) => Math.max(0, v)),
    sum = x.reduce((s, v) => s + v, 0)
  if (!sum) return x.map((_, i) => (i === Math.min(8, x.length - 1) ? total : 0))
  const exact = x.map((v) => (v * total) / sum),
    rounded = exact.map(Math.floor)
  const order = exact.map((v, i) => [i, v - rounded[i]]).sort((a, b) => b[1] - a[1])
  while (rounded.reduce((s, v) => s + v, 0) < total) rounded[order.shift()![0]]++
  return rounded
}
export function allocate(w: number[], i: number, value: number) {
  const next = w.map((x, j) => (i === j ? 0 : x))
  if (!next.some(Boolean)) next[i === 8 ? 0 : 8] = 1
  const weights = normalize(next, 100 - value)
  weights[i] = value
  return weights
}
export const factors: [string, string, number, number, number][] = [
  ['Fed funds', 'bp', -300, 300, 5],
  ['Oil', '%', -50, 100, 1],
  ['USD index', '%', -20, 20, 1],
  ['China GDP', 'pp', -3, 3, 0.1],
  ['Carbon', '$/tCO₂', 0, 300, 5],
  ['Volatility', '%', 0, 100, 1],
]
export const presets: [string, number[], number][] = [
  ['Global Recession', [-150, -32, 8, -2, 0, 66], 0],
  ['Aggressive Rate Hikes', [200, -6, 9, -0.4, 0, 25], 0],
  ['Oil Supply Shock', [25, 65, 2, -0.5, 0, 33], 8],
  ['Inflation Crisis', [150, 37, 6, -0.6, 35, 35], 0],
  ['China Growth Slowdown', [-25, -16, 4, -2.5, 0, 28], 2],
  ['Climate Transition Shock', [50, -12, 0, -0.3, 200, 23], 6],
  ['Market Liquidity Crisis', [-75, -21, 12, -1, 0, 95], 1],
]
// Return percentage points per +100bp, +10% oil, +10% USD, +1pp growth, $100/t, +10% relative vol.
export const coeff = [
  [-4, -0.55, -2, 0.7, -1.2, -1.3],
  [-3, 0.75, -2.5, 1.8, -2.8, -1.2],
  [-1.5, -0.7, -3, 4, -2, -1.4],
  [-2.5, 0.16, -4.5, 1.6, -1.6, -1.5],
  [0, -0.15, 0.4, -0.3, 0.04, 0.31],
  [0, -0.12, -0.5, 0.2, -0.55, -0.63],
  [-5.8, -0.3, -0.3, 0.5, -0.7, -1.25],
  [-2.6, 0.5, -4, -0.1, 0.2, 1.06],
  [0.5, 0, 0, 0, 0, 0],
  [0, 0, -0.2, 0.2, 0.92, -0.15],
]
export const fixed: Record<number, [number, number]> = { 4: [6.4, 53], 5: [4.8, 31], 9: [5.5, 40] }
export function impacts(shocks: number[]) {
  const scale = [100, 10, 10, 1, 100, 10]
  return coeff.map(
    (row, i) =>
      dot(
        row,
        shocks.map((x, j) => x / scale[j]),
      ) /
        100 +
      (fixed[i] ? bond(shocks[0] / 10000, ...fixed[i]) : 0),
  )
}
export const neutral = [0, 0, 0, 0, 0, 0]
export function metrics(weights: number[], shocks = neutral) {
  const w = weights.map((v) => v / 100),
    move = impacts(shocks)
  const cw = cov.map((row) => dot(row, w)),
    variance = dot(w, cw)
  const vol = Math.sqrt(variance) * (1 + shocks[5] / 100)
  const change = dot(w, move),
    ret = dot(w, mu) + change
  return {
    weights,
    change,
    ret,
    vol,
    sharpe: (ret - rf) / vol,
    contribution: cw.map((v, i) => (w[i] * v) / variance),
    move,
  }
}
// Pairwise coordinate minimisation of 0.5 w'Cw - lambda mu'w on the long-only simplex.
export function frontier() {
  const w = mu.map(() => 0.1)
  return Array.from({ length: 91 }, (_, k) => {
    const lambda = k === 0 ? 0 : Math.exp(-6 + k * 0.105)
    for (let pass = 0; pass < 90; pass++) {
      let max = 0
      const grad = cov.map((row, i) => dot(row, w) - lambda * mu[i])
      for (let a = 0; a < w.length; a++)
        for (let b = a + 1; b < w.length; b++) {
          const delta = Math.min(
            w[b],
            Math.max(-w[a], (grad[b] - grad[a]) / (cov[a][a] + cov[b][b] - 2 * cov[a][b])),
          )
          if (Math.abs(delta) < 1e-11) continue
          w[a] += delta
          w[b] -= delta
          for (let j = 0; j < w.length; j++) grad[j] += delta * (cov[j][a] - cov[j][b])
          max = Math.max(max, Math.abs(delta))
        }
      if (max < 1e-9) break
    }
    return metrics(w.map((v) => 100 * v))
  })
}
export function simulate(weights: number[], shocks = neutral, count = 10000) {
  const stats = metrics(weights, shocks),
    rng = random(641002)
  const paths: number[][] = [],
    ends: number[] = [],
    losses: number[] = []
  const drift = (Math.log(1 + stats.ret) - stats.vol ** 2 / 2) / 12,
    vol = stats.vol / Math.sqrt(12)
  for (let i = 0; i < count; i++) {
    let value = 1,
      peak = 1,
      loss = 0
    const path = [100]
    for (let j = 0; j < 12; j++) {
      const normal = Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng())
      value *= Math.exp(drift + vol * normal)
      peak = Math.max(value, peak)
      loss = Math.max(loss, 1 - value / peak)
      if (i < 18) path.push(100 * value)
    }
    ends.push(value - 1)
    losses.push(loss)
    if (i < 18) paths.push(path)
  }
  ends.sort((a, b) => a - b)
  losses.sort((a, b) => a - b)
  const q = (p: number) => ends[Math.floor((count - 1) * p)]
  const tail = Math.ceil(count * 0.05)
  const bins = Array<number>(28).fill(0),
    step = (q(1) - q(0)) / bins.length
  for (const x of ends) bins[Math.min(27, Math.floor((x - q(0)) / step))]++
  return {
    ...stats,
    paths,
    bins,
    levels: bins.map((_, i) => ((q(0) + (i + 0.5) * step) * 100).toFixed(1)),
    low: q(0.025),
    high: q(0.975),
    var95: -q(0.05),
    cvar: -ends.slice(0, tail).reduce((s, v) => s + v, 0) / tail,
    mdd: losses[Math.floor(count / 2)],
    count,
  }
}
export type Result = ReturnType<typeof simulate>
