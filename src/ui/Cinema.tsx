import {
  Play,
  Pause,
  X,
  RotateCcw,
  Camera,
  RectangleVertical,
  RectangleHorizontal,
  Video,
  Square,
  PanelTop,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useApp, set, cinema, controls } from '../store'
import { record, screenshot } from '../engine/capture'
import { pct, fmt } from '../data/markets'
import { metrics, presets } from '../finance/model'
import { Spark } from './panels'
export function Film({ brand }: { brand: React.ReactNode }) {
  const { film: t, pause, portrait, letter, recording, weights, sound } = useApp()
  const shock = Math.min(1, Math.max(0, (t - 28) * 0.23))
  const impact = metrics(weights, presets[6][1]).change * shock
  return (
    <div className={'film ' + (letter ? 'letter' : '')}>
      {((t >= 4 && t < 8) || t >= 55) && (
        <div className={t >= 55 ? 'signature end' : 'signature'}>
          {brand}
          {t >= 55 && (
            <>
              <p>Finance. Intelligence. Beyond.</p>
              <small>Designed &amp; Developed by Yulissa Zhang</small>
            </>
          )}
        </div>
      )}
      {t >= 8 && t < 55 && (
        <div className="filmCopy" key={t < 18 ? 1 : t < 28 ? 2 : t < 38 ? 3 : t < 46 ? 4 : 5}>
          {t < 18
            ? 'Global connections'
            : t < 28
              ? 'Financial pulse'
              : t < 38
                ? 'Liquidity shock'
                : t < 46
                  ? 'Climate intelligence'
                  : 'Portfolio galaxy'}
          <div>
            {t < 18
              ? '  ·  Asia Pacific'
              : t < 28
                ? '  ·  S&P 500  ' + pct(0.82 + Math.sin(t) * 0.08)
                : t < 38
                  ? '  ·  P&L ' + pct(100 * impact) + '  /  VIX ' + fmt(16.24 * (1 + 0.95 * shock))
                  : t < 46
                    ? '  ·  Physical risk  /  3°C'
                    : '  ·  Annual σ  ' + fmt(metrics(weights).vol * 100) + '%'}
          </div>
          {t > 18 && t < 38 && (
            <span className={t < 28 ? 'up' : 'down'}>
              <Spark id={42} delta={t < 28 ? 1 : -1} />
            </span>
          )}
          <small> · Simulated</small>
        </div>
      )}
      <div className="transport glass">
        <button
          title="Replay"
          onClick={() => {
            controls.seek(0)
            set({ pause: false })
          }}
        >
          <RotateCcw />
        </button>
        <button
          title="Pause or play"
          onClick={() => {
            if (t >= 60) controls.seek(0)
            set({ pause: !pause })
          }}
        >
          {pause ? <Play /> : <Pause />}
        </button>
        <input
          aria-label="Film"
          type="range"
          min="0"
          max="60"
          step=".1"
          value={t}
          onChange={(e) => controls.seek(+e.target.value)}
        />
        <small>{Math.floor(t)}s</small>
        <button
          title={portrait ? '16:9' : '9:16'}
          disabled={recording}
          onClick={() => set({ portrait: !portrait })}
        >
          {portrait ? <RectangleHorizontal /> : <RectangleVertical />}
        </button>
        <button title="Letterbox" onClick={() => set({ letter: !letter })}>
          <PanelTop />
        </button>
        <button
          title={sound ? 'Mute score (M)' : 'Enable score before recording (M)'}
          onClick={() => set({ sound: !sound })}
        >
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
        <button title="4K PNG" onClick={screenshot}>
          <Camera />
        </button>
        <button
          title={recording ? 'Stop recording' : 'Record scene'}
          className={recording ? 'down' : ''}
          onClick={record}
        >
          {recording ? <Square /> : <Video />}
        </button>
        <button title="Exit" onClick={() => cinema(false)}>
          <X />
        </button>
      </div>
    </div>
  )
}
