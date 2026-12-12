import { codes, dot, impacts } from './model'
import { cities, riskScore } from '../data/markets'

// Hypothetical local sleeves, percentages in the asset order of model.ts.
// These demonstrate factor transmission and are not national holdings.
const exposures: Record<number, number[]> = {
  //    US AU CN EM Gov Corp REIT Au cash green
  0: [53, 0, 0, 4, 18, 12, 8, 0, 5, 0],
  1: [20, 0, 0, 12, 26, 18, 12, 2, 5, 5],
  2: [0, 0, 64, 10, 10, 6, 5, 0, 0, 5],
  3: [12, 0, 36, 12, 5, 12, 15, 0, 4, 4],
  4: [15, 5, 10, 20, 10, 15, 15, 3, 2, 5],
  5: [22, 5, 8, 6, 36, 13, 5, 0, 2, 3],
  6: [6, 55, 5, 6, 8, 4, 7, 5, 0, 4],
  8: [16, 12, 0, 22, 6, 9, 12, 15, 8, 0],
  9: [15, 0, 6, 10, 26, 14, 8, 0, 3, 18],
  10: [15, 4, 8, 12, 20, 17, 4, 0, 0, 20],
  11: [13, 0, 0, 4, 27, 12, 5, 23, 12, 4],
  12: [24, 15, 0, 8, 16, 11, 10, 10, 4, 2],
  14: [15, 0, 22, 26, 12, 11, 4, 0, 3, 7],
  15: [8, 0, 2, 55, 12, 8, 4, 6, 2, 3],
}
export const regions = Object.entries(exposures).map(([id, weights]) => {
  const { lat, lon, country } = cities[+id]
  const area = country === 'United States' ? 'United States of America' : country
  return {
    country,
    area,
    lat,
    lon,
    weights,
    composition: weights
      .map((x, i) => (x ? codes[i] + ' ' + x + '%' : ''))
      .filter(Boolean)
      .join(' · '),
  }
})
export function regionalMoves(shocks: number[]) {
  const m = impacts(shocks)
  return regions
    .map((item) => ({ ...item, change: dot(item.weights, m) / 100 }))
    .sort((a, b) => a.change - b.change)
}
export function stressScore(vix: number, change: number) {
  return Math.min(100, riskScore(vix) + Math.round(200 * Math.max(0, -change)))
}
