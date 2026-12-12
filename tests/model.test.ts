import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  allocate,
  bond,
  capm,
  corr,
  dcf,
  drawdown,
  frontier,
  impacts,
  metrics,
  neutral,
  normalize,
  presets,
  simulate,
  wacc,
} from '../src/finance/model'
import { correlation, series } from '../src/finance/series'
import { cities, flows, quotes, session } from '../src/data/markets'
import { onGlobe } from '../src/engine/network'
import { climate, countries } from '../src/data/climate'
const base = [22, 13, 9, 7, 14, 9, 6, 8, 5, 7]
const near = (n: number, goal: number, e = 1e-9) =>
  assert.ok(Math.abs(n - goal) < e, n + ' differs from ' + goal)
test('CAPM, WACC and perpetuity with constant growth', () => {
  near(capm(1, 0.05, 0.06), 0.11)
  near(wacc(0.1, 0.05, 0.4, 0.3), 0.074)
  near(dcf([10], 0.1, 0.02), 125)
  assert.throws(() => dcf([1], 0.02, 0.02))
})
test('bp conversion, duration, convexity, parallel shift', () => {
  near(bond(0.01, 5, 30), -0.0485)
  near(impacts([100, 0, 0, 0, 0, 0])[4], -0.06135)
  near(impacts([-100, 0, 0, 0, 0, 0])[0], 0.04)
  near(metrics(base).change, 0)
})
test('long-only integer weights including removing last asset', () => {
  let weights = base
  for (let i = 0; i < 1010; i++) {
    const target = i % 10
    weights = allocate(weights, target, i % 101)
    assert.equal(weights[target], i % 101)
    assert.equal(
      weights.reduce((s, x) => s + x),
      100,
    )
    assert.ok(weights.every((x) => Number.isInteger(x) && x >= 0))
  }
  assert.equal(
    normalize([0, 0, 0]).reduce((s, x) => s + x),
    100,
  )
})
test('covariance portfolio risk and drawdown', () => {
  const m = metrics(base)
  near(
    m.contribution.reduce((s, x) => s + x),
    1,
  )
  near(m.ret, 0.0687, 1e-4)
  near(drawdown([100, 130, 91, 155]), 0.3)
  near(correlation([2, 4, 6], [7, 6, 5]), -1)
  corr.forEach((r, i) => {
    near(r[i], 1)
    r.forEach((v, j) => near(v, corr[j][i]))
  })
})
test('frontier long-only, min vol and max Sharpe', () => {
  const f = frontier(),
    m = metrics(base)
  assert.ok(f[0].vol <= m.vol)
  assert.ok(Math.max(...f.map((v) => v.sharpe)) >= m.sharpe)
  f.forEach((v, i) => {
    assert.ok(v.weights.every((x) => x >= -1e-10))
    near(
      v.weights.reduce((s, x) => s + x),
      100,
    )
    if (i) assert.ok(v.ret >= f[i - 1].ret - 1e-7)
  })
})
test('Monte Carlo is seeded, ordered and responds to shocks', () => {
  const a = simulate(base, neutral, 10000),
    b = simulate(base)
  assert.deepEqual(a, b)
  assert.ok(a.cvar >= a.var95 && a.low < a.ret && a.high > a.ret)
  assert.equal(
    a.bins.reduce((s, x) => s + x),
    10000,
  )
  for (const [, f] of presets) {
    const r = simulate(base, f, 1000)
    assert.ok(Number.isFinite(r.cvar) && r.vol > a.vol)
  }
})
test('prices, currencies, session hours and OHLC', () => {
  assert.equal(cities.length, 18)
  assert.equal(session(2, new Date('2024-11-15T02:00:00Z')), true)
  assert.equal(session(2, new Date('2024-11-16T02:00:00Z')), false)
  for (const [i, q] of quotes.entries()) {
    const data = series(i, 4).rows
    near(data.at(-1)!.close, q[1])
    data.forEach(({ ohlc: [o, c, l, h] }) => assert.ok(l <= Math.min(o, c) && h >= Math.max(o, c)))
  }
})
test('geographic and scenario coverage', () => {
  near(onGlobe(0, 0).z, 1)
  near(onGlobe(0, 90).x, 1)
  for (const c of cities) assert.ok(flows.some((f) => f.from === c.id || f.to === c.id))
  for (const c of countries) assert.ok(climate(c, 4)[2] >= climate(c, 1.5)[2])
})
test('v1 walkthrough · one cash instruction and a parallel 100 bp shock on USD 100,000', () => {
  const higherCash = allocate(base, 8, 20)
  assert.deepEqual(higherCash, [18, 11, 8, 6, 12, 7, 5, 7, 20, 6])
  const shift = [100, 0, 0, 0, 0, 0]
  // Independent decimal sensitivities. The three bond terms include half convexity.
  const delta = [-0.04, -0.03, -0.015, -0.025, -0.06135, -0.04645, -0.058, -0.026, 0.005, -0.053]
  for (const [weights, baseline, loss, tail, conditional] of [
    [base, 0.06871, 3758.95, 0.12521192931107628, 0.157070827585968],
    [higherCash, 0.06259, 3071.35, 0.10108059644813971, 0.12882487293284955],
  ] as const) {
    const m = simulate(weights, shift, 10000)
    const direct = weights.reduce((sum, w, i) => sum + (delta[i] * w) / 100, 0)
    near(metrics(weights).ret, baseline)
    near(m.change, direct)
    near(-m.change * 100000, loss)
    near(m.ret, baseline + direct)
    near(m.vol, metrics(weights).vol)
    near(m.var95, tail)
    near(m.cvar, conditional)
  }
})
