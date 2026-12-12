export const layers = [
  'Carbon emissions',
  'Carbon intensity',
  'Physical risk',
  'Transition risk',
  'Renewable energy',
  'Green finance',
  'Carbon pricing',
  'Climate exposure',
]
export const units = [
  'Mt CO₂',
  't CO₂ / $M GDP',
  '/ 100',
  '/ 100',
  '% of energy',
  'USD bn',
  'USD/t CO₂',
  '% of assets',
]
const profiles: Record<string, number[]> = {
  China: [10500, 545, 47, 64, 22, 138, 14, 35],
  Australia: [410, 275, 63, 59, 30, 30, 26, 28],
  'United States': [4800, 197, 48, 43, 24, 114, 28, 25],
  Japan: [1040, 234, 54, 42, 23, 42, 16, 32],
  India: [2700, 640, 67, 60, 25, 56, 7, 41],
  'United Kingdom': [330, 99, 46, 36, 42, 41, 68, 23],
  Germany: [680, 168, 36, 47, 48, 74, 78, 26],
  Canada: [590, 266, 38, 55, 64, 35, 55, 29],
  Brazil: [470, 225, 57, 29, 74, 32, 8, 22],
  Singapore: [51, 138, 61, 39, 9, 19, 17, 30],
  France: [298, 110, 33, 28, 29, 54, 71, 19],
  'South Korea': [628, 347, 45, 57, 14, 28, 20, 36],
}
export const countries = Object.keys(profiles)
export function climate(country: string, temp: number) {
  const raw = profiles[country]
  if (!raw) return []
  return raw.map((v, i) =>
    Math.min(
      [2e4, 1200, 100, 100, 100, 350, 300, 100][i],
      v *
        [
          0.6 + temp * 0.2,
          0.7 + 0.15 * temp,
          temp / 2,
          (5 - temp) / 3,
          1.4 - temp * 0.2,
          (5 - temp) / 3,
          (5 - temp) / 3,
          0.64 + temp * 0.18,
        ][i],
    ),
  )
}
export function paint(bytes: Uint8Array, names: string[], layer: number, temp: number) {
  for (const c of countries) {
    const i = names.indexOf(c === 'United States' ? 'United States of America' : c)
    if (i < 1) continue
    const value = climate(c, temp)[layer]
    const f = Math.min(1, value / [11000, 750, 100, 100, 85, 145, 85, 65][layer])
    const good = [4, 5].includes(layer)
    bytes.set(
      good ? [45, 175, 143, 42 + 198 * f] : [70 + 185 * f, 181 - 91 * f, 210 - 168 * f, 64 + 145 * f],
      i * 4,
    )
  }
}
