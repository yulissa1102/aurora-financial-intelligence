import { factors, presets, neutral } from './model'

const presetCN = [
  '全球衰退',
  '激进加息',
  '石油供应冲击',
  '通胀危机',
  '中国增长放缓',
  '气候转型冲击',
  '市场流动性危机',
]
const factorPatterns = [
  /利率|加息|降息|基点|basis points?|\bbps?\b|interest rate|fed funds/i,
  /原油|油价|\boil\b/i,
  /美元指数|USD index|DXY/i,
  /中国.*GDP|中国经济增速|China.*GDP/i,
  /碳价|carbon price/i,
  /波动率|volatility/i,
]

export function scenarioIntent(text: string) {
  const selected = presets.findIndex(
    ([name], i) => text.toLowerCase().includes(name.toLowerCase()) || text.includes(presetCN[i]),
  )
  if (selected >= 0) return { target: presets[selected][0], value: 0 }
  const index = factorPatterns.findIndex((pattern) => pattern.test(text))
  if (index < 0) return
  const num = text.replace(/CO2/gi, '').match(/[+−-]?\s*\d+(?:\.\d+)?/)
  if (!num && !/加息|降息/.test(text)) return
  let value = num ? Number(num[0].replace(/\s/g, '').replace('−', '-')) : 100
  if (/cut|fall|down|decline|drop|降|跌|减少|下调|decrease/i.test(text)) value = -Math.abs(value)
  if (index === 0 && /[%％]|percentage point|百分点/i.test(text)) value *= 100
  return { target: factors[index][0], value: Math.round(value * 1e6) / 1e6 }
}

export function resolveScenario(target: string, value: number) {
  const preset = presets.find(([name]) => name === target)
  if (preset) return { shocks: preset[1], origin: preset[2], name: preset[0] }
  const i = factors.findIndex(([name]) => name === (target || 'Fed funds'))
  if (i < 0 || !Number.isFinite(value)) return
  const [label, unit, min, max] = factors[i]
  if (value < min || value > max) return
  return {
    shocks: neutral.map((_, k) => (k === i ? value : 0)),
    origin: [0, 8, 0, 2, 6, 0][i],
    name: label + ' ' + value + ' ' + unit,
  }
}
