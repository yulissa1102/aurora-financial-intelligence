import { useEffect, useState } from 'react'
import { Download, ImageDown, X } from 'lucide-react'
import { quotes } from '../data/markets'
import { feeds } from '../data/api'
import { useApp, navigate, set } from '../store'
import { correlation, download, ranges, series } from '../finance/series'
import { Chart, line, png } from './Chart'
export default function Markets() {
  const { asset, real } = useApp()
  const fx = feeds((s) => s.fx)
  const [kind, choose] = useState('Area'),
    [r, range] = useState(4),
    [second, compare] = useState(5)
  const actual = real && asset === 10 && !!fx?.series.length && ['Area', 'Line'].includes(kind)
  useEffect(() => {
    if (actual && (r === 0 || r === 5)) range(4)
  }, [actual, r])
  const list = [0, 1, 2, 3, 4, 5, 6, 11, 12, 16]
  const data = series(asset, r),
    other = series(second, r)
  const rows = data.rows,
    labels = rows.map((x) => x.label)
  let x = actual ? fx!.series.slice(-rows.length).map((y) => y[0]) : labels
  const prices = actual
    ? fx!.series.slice(-rows.length).map((y) => y[1])
    : rows.map((y) => +y.close.toFixed(5))
  let csv = x.map((v, i) => [v, prices[i]])
  let cols = ['Time', data.name]
  let graph: object[] = [line(data.name, prices, kind === 'Area')]
  const norm = (rows: typeof data.rows) =>
    rows.map((row) => +((row.close / rows[0].close - 1) * 100).toFixed(3))
  let unit = actual ? 'USD per EUR' : asset > 13 && asset !== 16 ? '%' : 'Level'
  const heat = kind === 'Correlation'
  let extra = {}
  if (kind === 'Candles') {
    graph = [
      {
        type: 'candlestick',
        data: rows.map((x) => x.ohlc),
        itemStyle: {
          color: '#43d9a3',
          color0: '#f26b7a',
          borderColor: '#43d9a3',
          borderColor0: '#f26b7a',
        },
      },
    ]
    csv = rows.map((x) => [x.label, ...x.ohlc])
    cols = ['Time', 'Open', 'Close', 'Low', 'High']
  }
  if (kind === 'Compare') {
    unit = 'Cumulative %'
    const a = norm(rows),
      b = norm(other.rows)
    graph = [line(data.name, a), line(other.name, b)]
    csv = x.map((v, i) => [v, a[i], b[i]])
    cols.push(other.name)
  }
  if (heat || kind === 'Performance') {
    x = list.map((i) => quotes[i][0])
    const sample = list.map((i) => series(i, r).rows)
    if (heat) {
      const ret = sample.map((arr) => arr.map((d) => d.rate)),
        values = ret.flatMap((a, i) => ret.map((b, j) => [i, j, +correlation(a, b).toFixed(2)]))
      graph = [
        {
          type: 'heatmap',
          data: values,
          label: { show: innerWidth > 720, color: '#fff', fontSize: 11 },
        },
      ]
      extra = {
        yAxis: { type: 'category', data: x },
        tooltip: {
          trigger: 'item',
          confine: true,
          formatter: ({ value: [i, j, v] }: { value: number[] }) => x[i] + ' / ' + x[j] + ' ' + v,
        },
        visualMap: {
          min: -1,
          max: 1,
          show: false,
          inRange: { color: ['#90374c', '#142034', '#197761'] },
        },
      }
      unit = 'Pearson r'
      csv = values.map(([i, j, v]) => [x[i], x[j], v])
      cols = ['A', 'B', 'Correlation']
    } else {
      const perf = sample.map((a) => norm(a).at(-1)!)
      graph = [
        {
          type: 'bar',
          data: perf.map((v) => ({ value: v, itemStyle: { color: v < 0 ? '#ed7788' : '#53c5ac' } })),
        },
      ]
      unit = 'Return %'
      csv = x.map((v, i) => [v, perf[i]])
      cols = ['Asset', unit]
    }
  }
  if (kind === 'Yield curve') {
    x = ['1M', '3M', '6M', '1Y', '2Y', '5Y', '10Y', '20Y', '30Y']
    const y = [4.61, 4.57, 4.48, 4.35, 4.21, 4.17, 4.32, 4.49, 4.52]
    graph = [line('US Treasury', y, true)]
    unit = 'US Treasury %'
    csv = x.map((v, i) => [v, y[i]])
    cols = ['Tenor', unit]
  }
  const status = actual ? fx!.source + ' · ' + fx!.dataStatus : 'AURORA · SIMULATED'
  return (
    <section className="workspace glass scroll">
      <h3>
        Market pulse <span className="gold small">{status}</span>
        <button title="Close markets" onClick={() => navigate(0)}>
          <X size={18} />
        </button>
      </h3>
      <div className="row wrap">
        <select aria-label="Asset" value={asset} onChange={(e) => set({ asset: +e.target.value })}>
          {quotes.map((v, i) => (
            <option key={i} value={i}>
              {v[0]}
            </option>
          ))}
        </select>
        {kind === 'Compare' && (
          <select aria-label="Compare asset" value={second} onChange={(e) => compare(+e.target.value)}>
            {quotes.map((v, i) => (
              <option key={i} value={i}>
                {v[0]}
              </option>
            ))}
          </select>
        )}
        <b>{unit}</b>
        <span className="grow" />
        <button
          className="btn"
          onClick={() =>
            download(
              'Aurora-' + kind + '.csv',
              [['Source', status], cols, ...csv].map((y) => y.join(',')).join('\n'),
            )
          }
        >
          <Download size={15} />
          CSV
        </button>
        <button className="btn" onClick={() => png('market')}>
          <ImageDown size={15} />
          PNG
        </button>
      </div>
      <div className="tabs">
        {['Area', 'Line', 'Candles', 'Compare', 'Performance', 'Correlation', 'Yield curve'].map((v) => (
          <button key={v} aria-pressed={kind === v} onClick={() => choose(v)}>
            {v}
          </button>
        ))}
      </div>
      <Chart
        id="market"
        height="min(37vh,460px)"
        option={{
          xAxis: {
            type: 'category',
            data: x,
            axisLabel: {
              fontSize: 10,
              color: '#a2b1c4',
              rotate: heat || kind === 'Performance' ? 30 : 0,
              hideOverlap: true,
            },
          },
          dataZoom:
            heat || kind === 'Yield curve'
              ? []
              : [
                  { type: 'inside' },
                  {
                    type: 'slider',
                    height: 16,
                    bottom: 0,
                    borderColor: '#263344',
                    textStyle: { color: '#adc3de' },
                  },
                ],
          grid: { left: 5, right: 10, bottom: 33, top: 10, containLabel: true },
          series: graph,
          ...extra,
        }}
      />
      {kind !== 'Yield curve' && (
        <div className="tabs">
          {ranges.map((v, i) => (
            <button
              key={i}
              aria-pressed={r === i}
              disabled={actual && [0, 5].includes(i)}
              onClick={() => range(i)}
            >
              {v}
            </button>
          ))}
        </div>
      )}
      <small>
        {actual
          ? 'ECB daily reference observations · up to 260 dates.'
          : kind === 'Compare'
            ? data.name + ' (gold) vs ' + other.name + ' (blue). Indexed to period start.'
            : 'Illustrative series · no trading feed. Scroll on the chart to zoom.'}{' '}
        {real && !actual && ' Official data available under EUR/USD → Line or Area.'}
      </small>
    </section>
  )
}
