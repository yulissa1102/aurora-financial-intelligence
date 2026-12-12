import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cityFlows } from '../src/finance/flows'
import { cities, quotes } from '../src/data/markets'
import { series } from '../src/finance/series'
import { timeline } from '../src/data/timeline'
test('city accounting balances globally, by sector and by counterparty', () => {
  for (const k of [-1, 0, 1, 2, 3, 4]) {
    let balance = 0
    for (const { id } of cities) {
      const x = cityFlows(id, k)
      balance += x.net
      assert.equal(x.inbound + x.outbound, x.gross)
      assert.ok(x.concentration >= 0 && x.concentration <= 1)
      for (const other of cities)
        if (other.id !== id)
          assert.equal(cityFlows(id, k, other.id).net + cityFlows(other.id, k, id).net, 0)
    }
    assert.equal(balance, 0)
  }
  const sh = cityFlows(2)
  assert.deepEqual([sh.inbound, sh.outbound, sh.net, sh.gross], [68, 161, -93, 229])
})
test('one-day bars compound to the identical published demo snapshot', () => {
  quotes.forEach(([, v, d], i) => {
    const { rows } = series(i, 0)
    assert.equal(rows.at(-1)!.close, v)
    assert.ok(Math.abs(rows.reduce((a, r) => a * (1 + r.rate), 1) - 1 - d / 100) < 1e-10)
    assert.ok(Math.abs(v / rows[0].close - 1 - d / 100) < 1e-10)
    for (const {
      ohlc: [o, c, l, h],
    } of rows)
      assert.ok(l <= Math.min(o, c) && h >= Math.max(o, c))
  })
})
test('each replay contains three distinct dated sources inside the scrubber', () => {
  for (let i = 0; i < 6; i++) {
    const entries = timeline(i, 'anchor', 'https://example.org')
    assert.equal(new Set(entries.map((t) => t[2])).size, 3)
    entries.forEach(([d, , url], j) => {
      assert.ok(d >= -14 && d <= 28 && url.startsWith('https://'))
      if (j) assert.ok(entries[j - 1][0] < d)
    })
  }
})
import { regions, regionalMoves, stressScore } from '../src/finance/regions'
import { metrics, neutral, presets } from '../src/finance/model'
import areas from '../src/data/areas.json'
test('regional stress uses documented full baskets and valid atlas regions', () => {
  for (const x of regions) {
    assert.ok(areas.includes(x.area), x.area)
    assert.equal(
      x.weights.reduce((a, b) => a + b),
      100,
      x.country,
    )
  }
  assert.ok(regionalMoves(neutral).every((x) => x.change === 0))
  for (const [, shocks] of presets) {
    const rows = regionalMoves(shocks)
    assert.ok(rows[0].change < rows.at(-1)!.change)
    for (const x of rows) assert.ok(Math.abs(x.change - metrics(x.weights, shocks).change) < 1e-12)
  }
  assert.equal(stressScore(16.24, -0.04), 50)
  assert.equal(stressScore(32, -0.5), 100)
})
import { resolveScenario, scenarioIntent } from '../src/finance/scenarioIntent'
test('bilingual scenario commands convert units and reject out-of-bounds inputs', () => {
  const parse = (s: string) => {
    const x = scenarioIntent(s)!
    return resolveScenario(x.target, x.value)?.shocks
  }
  assert.deepEqual(parse('加息100个基点'), [100, 0, 0, 0, 0, 0])
  assert.deepEqual(parse('interest rates fall by 1.25%'), [-125, 0, 0, 0, 0, 0])
  assert.deepEqual(parse('油价下降12%'), [0, -12, 0, 0, 0, 0])
  assert.deepEqual(parse('USD index +5%'), [0, 0, 5, 0, 0, 0])
  assert.deepEqual(parse('中国GDP下调0.8个百分点'), [0, 0, 0, -0.8, 0, 0])
  assert.deepEqual(parse('Carbon price $150 / tCO2'), [0, 0, 0, 0, 150, 0])
  assert.deepEqual(parse('Volatility shock 50%'), [0, 0, 0, 0, 0, 50])
  for (const [name, shocks] of presets) assert.deepEqual(parse(name), shocks)
  assert.equal(parse('加息310个基点'), undefined)
  assert.equal(parse('oil -60%'), undefined)
  assert.equal(resolveScenario('unrecognised', 12), undefined)
})
