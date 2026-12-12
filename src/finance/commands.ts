import { resolveScenario, scenarioIntent } from './scenarioIntent'
import { cityFlows } from './flows'
import { z } from 'zod'
import { assets, allocate, metrics, simulate } from './model'
import { cities, markets, quotes, pct, fmt } from '../data/markets'
import { climate, countries, layers } from '../data/climate'
import { feeds } from '../data/api'
import { download } from './series'
import { set, get, aim, theme, cinema, selectCity, navigate, themes, modules } from '../store'
const actions = [
  'focusCountry',
  'focusCity',
  'compareCountries',
  'toggleLayer',
  'changeTheme',
  'openModule',
  'runSimulation',
  'loadHistoricalEvent',
  'updatePortfolio',
  'generateReport',
  'enterCinematicMode',
  'answer',
] as const
export const command = z
  .object({
    action: z.enum(actions),
    target: z.string().max(100).default(''),
    value: z.number().finite().default(0),
  })
  .strict()
export type Command = z.infer<typeof command>
export const years = [2008, 2016, 2020, 2022, 2023, 2024]
const translations = [
  '中国',
  '澳大利亚',
  '美国',
  '日本',
  '印度',
  '英国',
  '德国',
  '加拿大',
  '巴西',
  '新加坡',
  '法国',
  '韩国',
]
const cityCN = [
  '纽约',
  '伦敦',
  '上海',
  '香港',
  '新加坡',
  '东京',
  '悉尼',
  '墨尔本',
  '迪拜',
  '巴黎',
  '法兰克福',
  '苏黎世',
  '多伦多',
  '旧金山',
  '首尔',
  '孟买',
  '北京',
  '深圳',
]
const modulesCN = ['总览', '资金流', '行情', '时光机', '情景', '气候', '投资组合']
export function intent(text: string): Command {
  const q = text.toLowerCase()
  const match = (v: string) => q.includes(v.toLowerCase())
  const cmd = (action: Command['action'], target = '', value = 0) => ({ action, target, value })
  const names = countries.filter(
    (c, i) =>
      match(c) ||
      match(translations[i]) ||
      (i === 1 && match('澳洲')) ||
      (i === 2 && /\bus(a)?\b/.test(q)),
  )
  const city = markets.find((c, i) => match(c) || match(cityCN[i]))
  const year = years.find((y) => match(String(y)))
  const asset = assets.find(
    (a, i) =>
      match(a) ||
      match(
        [
          '美股',
          '澳股',
          '中国股票',
          '新兴市场',
          '政府债券',
          '公司债券',
          '房地产信托',
          '黄金',
          '现金',
          '绿色债券',
        ][i],
      ),
  )
  const num = parseFloat(q.match(/[+-]?\d+(?:\.\d+)?/)?.[0] || '100')
  if (year) return cmd('loadHistoricalEvent', '', year)
  if (/cinema|电影/.test(q)) return cmd('enterCinematicMode')
  if (/report|报告/.test(q)) return cmd('generateReport')
  const macro = scenarioIntent(q)
  if (macro) return cmd('runSimulation', macro.target, macro.value)
  if (/theme|主题|emerald|arctic|midnight|翡翠|冰川/.test(q))
    return cmd(
      'changeTheme',
      themes.find((t) => match(t.split(' ')[0]) || match(t.split(' ')[1])) ||
        themes[/翡翠/.test(q) ? 2 : /冰川/.test(q) ? 1 : (get().theme + 1) % 3],
    )
  if (asset && /\d+\s*%/.test(q)) return cmd('updatePortfolio', asset, num)
  const layer = layers.find(
    (a, i) =>
      match(a) ||
      match(
        ['碳排放', '碳强度', '物理风险', '转型风险', '可再生能源', '绿色金融', '碳定价', '气候敞口'][i],
      ),
  )
  if (layer) return cmd('toggleLayer', layer)
  if (/climate|气候|esg/.test(q)) return cmd('toggleLayer', 'Physical risk')
  if (names.length > 1) return cmd('compareCountries', names.join(','))
  if (city) return cmd('focusCity', city)
  if (names.length) return cmd('focusCountry', names[0])
  const mod = modules.find((m, i) => match(m) || match(modulesCN[i]))
  if (mod || /portfolio|市场|组合|flows|markets|模拟/.test(q))
    return cmd(
      'openModule',
      mod || modules[/portfolio|组合/.test(q) ? 6 : /flows/.test(q) ? 1 : /模拟/.test(q) ? 4 : 2],
    )
  return cmd('answer')
}
export function gdpComparison(names: string[]) {
  const data = get().real ? feeds.getState().gdp?.series : undefined
  const code: Record<string, string> = { Australia: 'AUS', China: 'CHN', 'United States': 'USA' }
  const year = data
    ?.map((x) => x[0])
    .reverse()
    .find((y) => names.every((n) => data.some((x) => x[0] === y && x[2] === code[n])))
  if (!year || !data) return null
  return {
    year,
    values: names.map((n) => data.find((x) => x[0] === year && x[2] === code[n])![1] / 1e12),
  }
}
export function snapshot() {
  const s = get(),
    m = metrics(s.weights, s.mod === 4 ? s.shocks : undefined)
  return {
    module: modules[s.mod],
    simulated: {
      quotes: quotes.map(([n, v, d]) => [n, v, d]),
      portfolio: { assets, weights: s.weights, expected: m.ret, volatility: m.vol },
      shocks: s.mod === 4 ? s.shocks : null,
    },
    official: s.real
      ? {
          ECB: feeds.getState().fx?.series.at(-1),
          WorldBankGDP: feeds.getState().gdp?.series.slice(-12),
        }
      : null,
  }
}
export async function execute(raw: unknown, zh = false) {
  const { action, target, value } = command.parse(raw)
  const say = (en: string, cn: string) => (zh ? cn : en)
  const invalid = say('Please specify a supported market or value.', '请指定支持的市场或参数。')
  if (action === 'focusCity') {
    const i = markets.indexOf(target)
    if (i < 0) return invalid
    navigate(0)
    selectCity(i)
    return (
      say('Focused on ', '已定位至 ') +
      target +
      ' · ' +
      quotes[cities[i].asset][0] +
      ' ' +
      pct(quotes[cities[i].asset][2]) +
      say(' · Simulated annual net flow ', ' · 模拟年度净流入 ') +
      cityFlows(i).net +
      ' USD bn'
    )
  }
  if (action === 'focusCountry' || action === 'compareCountries') {
    const names = Array.from(new Set(target.split(',').map((s) => s.trim())))
    if (!names.length || names.length > 4 || !names.every((c) => countries.includes(c))) return invalid
    navigate(0)
    const c = cities.find((t) => t.country === names[0])
    aim(
      names.length > 1 ? 14 : (c?.lat ?? -12),
      names.length > 1 ? 157 : (c?.lon ?? -50),
      names.length > 1 ? 0.92 : 1.04,
    )
    set({ countries: names, auto: false })
    const real = gdpComparison(names)
    const values = real?.values ?? names.map((n) => climate(n, 2)[7])
    const high = Math.max(...values),
      low = Math.min(...values)
    const spread =
      names.length > 1
        ? say('. Highest · ', '。最高为 ') +
          names[values.indexOf(high)] +
          say('. Range · ', '，极差 ') +
          fmt(high - low) +
          (real ? ' USD tn' : say(' pp', ' 个百分点'))
        : ''
    return (
      (real
        ? 'World Bank GDP ' + real.year + ' (USD tn)'
        : say('Illustrative asset exposure at 2°C', '2°C 模拟资产敞口')) +
      ' · ' +
      names
        .map((n, i) => n + ' ' + (real ? fmt(real.values[i]) : fmt(climate(n, 2)[7]) + '%'))
        .join(' / ') +
      spread
    )
  }
  if (action === 'toggleLayer' && layers.includes(target)) {
    navigate(5)
    set({ layer: layers.indexOf(target) })
    const i = layers.indexOf(target),
      temp = get().temp
    return (
      target +
      ' · ' +
      temp +
      '°C · ' +
      say('Simulated', '模拟') +
      ' · ' +
      say('Australia', '澳大利亚') +
      ' ' +
      fmt(climate('Australia', temp)[i], 1) +
      ' / ' +
      say('China', '中国') +
      ' ' +
      fmt(climate('China', temp)[i], 1)
    )
  }
  if (action === 'openModule' && modules.includes(target)) {
    navigate(modules.indexOf(target))
    if (target === modules[6]) {
      const m = simulate(get().weights)
      return (
        say('Annual volatility ', '年化波动率 ') +
        fmt(m.vol * 100) +
        '% · VaR 95% ' +
        fmt(100 * m.var95) +
        '% · CVaR ' +
        fmt(m.cvar * 100) +
        '%'
      )
    }
    return say('Opened ', '已打开 ') + target
  }
  if (action === 'loadHistoricalEvent' && years.includes(value)) {
    navigate(3)
    set({ event: years.indexOf(value), pause: false })
    return value + say(' replay · simulated price paths.', ' 事件回放，价格为模拟路径。')
  }
  if (action === 'runSimulation') {
    const scenario = resolveScenario(target, value)
    if (!scenario) return invalid
    const { shocks, origin, name } = scenario
    const { run } = await import('../ui/Lab')
    navigate(4)
    run(shocks, origin)
    const m = metrics(get().weights, shocks)
    return (
      say('Illustrative · ', '模拟 · ') +
      name +
      say(' · portfolio impact ', ' · 组合影响 ') +
      pct(m.change * 100) +
      say(' · annual volatility ', ' · 年化波动率 ') +
      fmt(m.vol * 100) +
      '%' +
      say(' · Based on Scenario Lab assumptions.', '。依据为情景实验室的模拟敏感度。')
    )
  }
  if (
    action === 'updatePortfolio' &&
    assets.includes(target) &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 100
  ) {
    navigate(6)
    set({ weights: allocate(get().weights, assets.indexOf(target), value) })
    return target + ' → ' + value + say('%. Other positions rescaled.', '%，其余仓位按比例调整。')
  }
  if (action === 'changeTheme' && themes.includes(target)) {
    theme(themes.indexOf(target))
    return target
  }
  if (action === 'enterCinematicMode') {
    cinema()
    return 'AURORA'
  }
  if (action === 'generateReport') {
    download(
      'AURORA-report.json',
      JSON.stringify({ notice: 'Illustrative Scenario / Educational Use', ...snapshot() }, null, 2),
    )
    return say('Downloaded the current analysis as JSON.', '当前分析已导出为 JSON。')
  }
  if (action !== 'answer') return invalid
  const indices = quotes.slice(0, 7),
    up = indices.filter((x) => x[2] > 0).length
  return say(
    'In the demo, ' +
      up +
      ' of ' +
      indices.length +
      ' indices advanced. Try a comparison, a shock or a portfolio review.',
    '模拟行情中 ' +
      indices.length +
      ' 个指数有 ' +
      up +
      ' 个上涨。可以尝试国家对比、利率冲击或组合风险分析。',
  )
}
