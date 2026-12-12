import { useEffect, useRef } from 'react'
import * as echarts from 'echarts/core'
import { BarChart, LineChart, CandlestickChart, HeatmapChart, ScatterChart } from 'echarts/charts'
import {
  TooltipComponent,
  GridComponent,
  VisualMapComponent,
  DataZoomComponent,
  LegendComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
echarts.use([
  BarChart,
  LineChart,
  HeatmapChart,
  CandlestickChart,
  ScatterChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  VisualMapComponent,
  DataZoomComponent,
  CanvasRenderer,
])
export const tones = [
  '#ebc487',
  '#72c7f5',
  '#43d9a3',
  '#f26b7a',
  '#baa6fb',
  '#efe4c6',
  '#84acd6',
  '#dd8d75',
  '#d2df77',
  '#91a9b5',
]
const axis = {
  axisLabel: { color: '#97a8c0', fontSize: 10, hideOverlap: true },
  axisLine: { lineStyle: { color: '#243246' } },
  splitLine: { lineStyle: { color: '#aadaff12' } },
}
export function Chart({
  option,
  height = 195,
  id,
}: {
  option: echarts.EChartsCoreOption
  height?: number | string
  id?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!,
      chart = echarts.init(el)
    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(el)
    return () => {
      observer.disconnect()
      chart.dispose()
    }
  }, [])
  useEffect(() => {
    const chart = echarts.getInstanceByDom(ref.current!)!
    chart.setOption(
      {
        animationDuration:
          matchMedia('(prefers-reduced-motion: reduce)').matches || localStorage.reduced === 'true'
            ? 0
            : 420,
        color: tones,
        grid: { left: 12, top: 16, right: 14, bottom: 8, containLabel: true },
        tooltip: {
          trigger: 'axis',
          confine: true,
          axisPointer: { type: 'cross' },
          backgroundColor: '#0c1626',
          borderColor: '#34465b',
          textStyle: { color: '#e8edf4', fontSize: 12 },
        },
        ...option,
        xAxis: { ...axis, ...(option.xAxis as object) },
        yAxis: { ...axis, type: 'value', scale: true, ...(option.yAxis as object) },
      },
      true,
    )
  }, [option])
  return <div id={id} ref={ref} style={{ height, width: '100%', minWidth: 0 }} />
}
export function png(id: string) {
  const chart = echarts.getInstanceByDom(document.getElementById(id)!)
  if (chart) {
    const a = document.createElement('a')
    a.href = chart.getDataURL({ pixelRatio: 3, backgroundColor: '#0c111b' })
    a.download = 'AURORA-' + id + '.png'
    a.click()
  }
}
export const line = (name: string, data: number[], area = false) => ({
  type: 'line',
  name,
  data,
  showSymbol: false,
  lineStyle: { width: 1.65 },
  areaStyle: area ? { opacity: 0.11 } : undefined,
})
export function Bars({
  names,
  values,
  height = 210,
}: {
  names: string[]
  values: number[]
  height?: number
}) {
  return (
    <Chart
      height={height}
      option={{
        xAxis: {
          type: 'category',
          data: names,
          axisLabel: { color: '#91a6bb', fontSize: 10, rotate: 30, interval: 0 },
        },
        series: [
          {
            type: 'bar',
            data: values.map((y) => ({
              value: +y.toFixed(3),
              itemStyle: { color: y < 0 ? tones[3] : tones[1] },
            })),
          },
        ],
      }}
    />
  )
}
