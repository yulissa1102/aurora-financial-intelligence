import { Tape, PortfolioLink } from './ui/Tape'
import { Film } from './ui/Cinema'
import { Orb } from './ui/Orb'
import { soundSystem } from './engine/sound'
import { calibrate, openCamera, closeCamera } from './engine/gestures'
import { Sources, Method } from './ui/Info'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Globe2,
  Network,
  ChartCandlestick,
  History,
  FlaskConical,
  Leaf,
  Orbit,
  Volume2,
  VolumeX,
  Settings2,
  Palette,
  Maximize,
  Play,
  Plus,
  Minus,
  Scan,
  RotateCcw,
  Layers3,
  ChevronRight,
  ChevronLeft,
  X,
  Clapperboard,
  Keyboard,
  Hand,
  ThumbsUp,
  MousePointerClick,
  Database,
  BookOpen,
} from 'lucide-react'
import {
  get,
  set,
  useApp,
  modules,
  controls,
  theme,
  themes,
  reset,
  cinema,
  navigate,
  fullscreen,
  selectCity,
} from './store'
import { cities, session, localTime, volume, quotes, pct } from './data/markets'
import { start } from './engine/world'
import { MarketList, Risk, Brief, CityPanel, NetworkPanel } from './ui/panels'
import '@fontsource-variable/inter/index.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import './style.css'
import './upgrades.css'
const Assistant = lazy(() => import('./ui/Assistant'))
const Compare = lazy(() => import('./ui/Assistant').then((m) => ({ default: m.Compare })))
const Markets = lazy(() => import('./ui/Markets'))
const Replay = lazy(() => import('./ui/History'))
const Lab = lazy(() => import('./ui/Lab'))
const Model = lazy(() => import('./ui/Lab').then((m) => ({ default: m.Model })))
const Climate = lazy(() => import('./ui/Climate'))
const Case = lazy(() => import('./ui/Climate').then((m) => ({ default: m.Case })))
import { codes } from './finance/model'
const icons = [Globe2, Network, ChartCandlestick, History, FlaskConical, Leaf, Orbit]
const shortcuts: Record<string, string> = {
  Space: 'Play / pause',
  F: 'Fullscreen',
  C: 'Cinematic mode',
  H: 'Focus mode',
  R: 'Reset camera',
  G: 'Gesture controls',
  M: 'Sound',
  T: 'Cycle themes',
  '1–7': 'Switch modules',
  Esc: 'Back',
  '?': 'Keyboard shortcuts',
}
const show = (dialog: string) => set({ dialog })
function Brand() {
  return (
    <div className="brand">
      <img src="/aurora.svg" alt="" />
      <div>
        <div>
          {Array.from('AURORA').map((v, i) => (
            <span style={{ '--i': i } as React.CSSProperties} key={i}>
              {v}
            </span>
          ))}
        </div>
        <small>Global Financial Intelligence</small>
      </div>
    </div>
  )
}
function Clocks() {
  const [date, clock] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => clock(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="clocks">
      {[-1, 0, 1, 2, 6].map((i) => (
        <div key={i} className={i === -1 ? 'gold' : ''}>
          <span>{cities[i]?.name || 'UTC'}</span>
          <b className="num">{localTime(cities[i]?.tz || 'UTC', date, i === -1)}</b>
        </div>
      ))}
    </div>
  )
}
function MarketStatus() {
  const [date, clock] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => clock(new Date()), 30000)
    return () => clearInterval(id)
  }, [])
  const open = cities.some((c) => session(c.id, date))
  const mod = useApp((s) => s.mod)
  return (
    <div className={'status ' + (open ? '' : 'closed')}>
      <span>{modules[mod]}</span>
      <small>
        <i className="dot" />
        {open ? 'Markets open' : 'Markets closed'}
      </small>
    </div>
  )
}
function Header() {
  const { sound, mod, real } = useApp()
  return (
    <header>
      <button onClick={() => navigate(0)} title="Overview">
        <Brand />
      </button>
      <MarketStatus />
      <Clocks />
      <div className="actions">
        <button className="badge" onClick={() => show('Data sources')}>
          <i className="dot" />
          {mod === 3 ? 'Replay · Demo' : real ? 'Mixed data' : 'Demo Mode'}
        </button>
        <button className="quickTheme" title="Change theme (T)" onClick={() => theme()}>
          <Palette />
        </button>
        <button className="audio" title="Sound (M)" onClick={() => set({ sound: !sound })}>
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
        <button title="Settings" onClick={() => show('Settings')}>
          <Settings2 />
        </button>
        <button title="Fullscreen (F)" onClick={fullscreen}>
          <Maximize />
        </button>
      </div>
    </header>
  )
}
function Dock() {
  const { mod } = useApp()
  return (
    <nav className="glass">
      {modules.map((v, i) => {
        const Icon = icons[i]
        return (
          <button
            title={i + 1 + ' · ' + v}
            aria-current={mod === i ? 'page' : undefined}
            key={i}
            onClick={() => navigate(i)}
          >
            <Icon />
            {v}
          </button>
        )
      })}
    </nav>
  )
}
function Tools() {
  const { auto, hide, pause, mod } = useApp()
  return (
    <div className="tools glass">
      <button title="Zoom out" onClick={() => controls.zoom(0.81)}>
        <Minus />
      </button>
      <button title="Zoom in" onClick={() => controls.zoom(1.22)}>
        <Plus />
      </button>
      <i />
      <button
        className={auto && !pause ? 'gold' : ''}
        title="Auto orbit / free exploration"
        onClick={() => set({ auto: !auto, pause: false, reduced: false })}
      >
        <Orbit />
      </button>
      <button title="Reset camera (R)" onClick={reset}>
        <RotateCcw />
      </button>
      {mod === 6 ? (
        <button title="Model assumptions" onClick={() => show('Model assumptions')}>
          <BookOpen />
        </button>
      ) : (
        <button title="Map layers" onClick={() => show('Map layers')}>
          <Layers3 />
        </button>
      )}
      <i />
      <button title="Focus mode (H)" onClick={() => set({ hide: !hide })}>
        <Scan />
      </button>
    </div>
  )
}
function Pins() {
  return (
    <div className="pins">
      {cities.map((c) => (
        <button
          key={c.id}
          id={'pin' + c.id}
          aria-label={
            c.name + ' · ' + (session(c.id) ? 'Open' : 'Closed') + ' · $' + volume(c.id) + 'B simulated'
          }
          onClick={() => selectCity(c.id)}
          className="pin"
          style={{ '--r': 6 + Math.sqrt(volume(c.id)) * 0.32 + 'px' } as React.CSSProperties}
        >
          <span>
            {c.name}
            <small>
              {session(c.id) ? 'Open' : 'Closed'} · ${volume(c.id)}B<br />
              Simulated annual flow
            </small>
          </span>
        </button>
      ))}
    </div>
  )
}
function Sides() {
  const { left, right, mod, city, countries } = useApp()
  const [drawer, toggle] = useState('')
  const narrow = innerWidth <= 900
  useEffect(() => toggle(''), [mod])
  if (mod === 2)
    return (
      <Suspense>
        <Markets />
      </Suspense>
    )
  const extra = mod >= 3

  return (
    <>
      {extra ? (
        <div className={'analytics ' + (left ? '' : 'noLeft ') + (right ? '' : 'noRight ') + drawer}>
          <Suspense>{mod === 3 ? <Replay /> : mod === 5 ? <Climate /> : <Lab />}</Suspense>
        </div>
      ) : (
        <>
          {left && (
            <aside className={'left ' + (drawer === 'l' ? 'open' : '')}>
              {mod === 1 ? (
                <NetworkPanel />
              ) : (
                <div className="glass markets">
                  <MarketList />
                  <MarketList fx />
                </div>
              )}
            </aside>
          )}
          {right && (
            <aside
              className={
                'right ' +
                (drawer === 'r' ? 'open ' : '') +
                (city >= 0 || countries.length ? 'detail' : '')
              }
            >
              {countries.length ? (
                <Suspense>
                  <Compare />
                </Suspense>
              ) : city >= 0 ? (
                <CityPanel />
              ) : (
                <>
                  <Risk />
                  <Brief />
                </>
              )}
            </aside>
          )}
        </>
      )}
      <button
        title="Toggle left panel"
        className={'edge l ' + (narrow ? (drawer === 'l' ? '' : 'off') : left ? '' : 'off')}
        onClick={() => (narrow ? toggle(drawer === 'l' ? '' : 'l') : set({ left: !left }))}
      >
        {left ? <ChevronLeft /> : <ChevronRight />}
      </button>
      <button
        title="Toggle right panel"
        className={'edge r ' + (narrow ? (drawer === 'r' ? '' : 'off') : right ? '' : 'off')}
        onClick={() => (narrow ? toggle(drawer === 'r' ? '' : 'r') : set({ right: !right }))}
      >
        {right ? <ChevronRight /> : <ChevronLeft />}
      </button>
    </>
  )
}
function Settings() {
  const s = useApp()
  return (
    <>
      <label>
        Theme
        <select value={s.theme} onChange={(e) => theme(+e.target.value)}>
          {themes.map((x, i) => (
            <option key={i} value={i}>
              {x}
            </option>
          ))}
        </select>
      </label>
      <label>
        Graphics
        <select value={s.quality} onChange={(e) => set({ quality: e.target.value })}>
          {['AUTO', 'ULTRA', 'HIGH', 'MEDIUM', 'LOW'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Reduced motion
        <input
          type="checkbox"
          checked={s.reduced}
          onChange={() => {
            localStorage.reduced = !s.reduced
            set({ reduced: !s.reduced, auto: s.reduced })
          }}
        />
      </label>
      <label>
        Sound
        <input type="checkbox" checked={s.sound} onChange={() => set({ sound: !s.sound })} />
      </label>
      <label>
        Volume
        <input
          type="range"
          min="0"
          max="1"
          step=".01"
          value={s.volume}
          onChange={(e) => set({ volume: +e.target.value })}
        />
      </label>
      <div className="menu">
        <button
          disabled={!s.webgl}
          onClick={() => {
            navigate(0)
            set({ intro: true, dialog: '', pause: false, hide: false })
          }}
        >
          <Play /> Replay intro
        </button>
        <button disabled={!s.webgl} onClick={() => cinema()}>
          <Clapperboard /> Cinematic mode
        </button>
        <button onClick={() => show('Map layers')}>
          <Layers3 /> Map layers
        </button>
        <button onClick={() => show('Gestures')}>
          <Hand /> Gestures
        </button>
        <button onClick={() => show('Data sources')}>
          <Database /> Data sources
        </button>
        <button onClick={() => show('Methodology')}>
          <BookOpen /> Methodology
        </button>
        <button onClick={() => show('Shortcuts')}>
          <Keyboard /> Shortcuts
        </button>
      </div>
      <small>Designed &amp; Developed by Yulissa Zhang</small>
    </>
  )
}
function Dialog() {
  const s = useApp()
  return (
    <div className="shade" onMouseDown={(e) => e.target === e.currentTarget && show('')}>
      <section className="glass modal scroll" role="dialog" aria-label={s.dialog}>
        <h3>
          {s.dialog}
          <button title="Close" onClick={() => show('')}>
            <X size={19} />
          </button>
        </h3>
        {s.dialog === 'Data sources' && <Sources />}
        {s.dialog === 'Methodology' && <Method />}
        <Suspense>
          {s.dialog === 'Model assumptions' && <Model />}
          {['Yamaha', 'Tesla', 'Philip Morris International'].includes(s.dialog) && (
            <Case name={s.dialog} />
          )}
        </Suspense>
        {s.dialog === 'Gestures' && (
          <>
            <div className="gestureGuide">
              <div>
                <Hand />
                <span>
                  <strong>Open palm · Move</strong>
                  <small>张开手掌，用掌心移动光标。</small>
                </span>
              </div>
              <div>
                <MousePointerClick />
                <span>
                  <strong>V sign · Select · 0.4 s</strong>
                  <small>对准后伸出食指和中指比 V，等金环转满。</small>
                </span>
              </div>
              <div>
                <ThumbsUp />
                <span>
                  <strong>Thumb up · Pause / resume · 0.7 s</strong>
                  <small>竖起拇指，其他手指收拢。再次操作前先张开手掌。</small>
                </span>
              </div>
            </div>
            <p className="gestureHelp">
              Open your palm again between actions. Turn your wrist to rotate, swipe quickly to switch
              modules, or spread two open palms to zoom. Camera frames stay in this browser.
            </p>
            <button
              className="btn primary wide"
              onClick={() => {
                if (s.gesture) closeCamera()
                else openCamera()
              }}
            >
              {s.gesture ? 'Turn camera off' : 'Enable camera'}
            </button>
            {s.gesture && (
              <button className="btn wide" onClick={calibrate}>
                Calibrate pointer at centre
              </button>
            )}
          </>
        )}
        {s.dialog === 'Settings' && <Settings />}
        {s.dialog === 'Market briefing' && <Brief full />}
        {s.dialog === 'Shortcuts' &&
          Object.entries(shortcuts).map(([k, v]) => (
            <div className="pair" key={k}>
              {v}
              <kbd>{k}</kbd>
            </div>
          ))}
        {s.dialog === 'Map layers' &&
          (['flow', 'labels', 'borders'] as const).map((k, i) => (
            <label key={k}>
              {['Capital flows', 'Financial centres', 'Country boundaries'][i]}
              <input type="checkbox" checked={s[k]} onChange={() => set({ [k]: !s[k] })} />
            </label>
          ))}
      </section>
    </div>
  )
}
function hotkey(e: KeyboardEvent) {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
  const s = get(),
    k = e.key.toLowerCase()
  if (k === 'escape') {
    if (s.dialog) show('')
    else if (s.chat) set({ chat: false })
    else if (s.cinema) cinema(false)
    else if (s.intro || s.hide) set({ intro: false, hide: false })
    else navigate(0)
    return
  }
  if (
    (e.target as HTMLElement).matches(
      'input:not([type=range],[type=checkbox]),textarea,select,[contenteditable]',
    )
  )
    return
  if (s.intro) {
    if (k === ' ') {
      e.preventDefault()
      set({ intro: false })
    }
    return
  }
  const map: Record<string, () => void> = {
    ' ': () => set({ pause: !s.pause }),
    f: fullscreen,
    c: () => cinema(!s.cinema),
    h: () => set({ hide: !s.hide }),
    r: reset,
    g: () => show('Gestures'),
    m: () => set({ sound: !s.sound }),
    t: () => theme(),
    '?': () => show('Shortcuts'),
  }
  if (map[k]) {
    e.preventDefault()
    map[k]()
  } else if (/^[1-7]$/.test(k)) {
    if (s.cinema) cinema(false)
    navigate(+k - 1)
  }
}
function App() {
  const s = useApp(),
    ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const end = start(ref.current!)
    const silence = soundSystem()
    window.addEventListener('keydown', hotkey)
    return () => {
      end?.()
      silence()
      closeCamera()
      window.removeEventListener('keydown', hotkey)
    }
  }, [])
  useEffect(() => {
    if (!s.webgl) return
    const resize = () => {
      if (!get().recording) set({ portrait: innerHeight > innerWidth })
    }
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [s.webgl])
  const visible = s.ready && !s.intro && !s.cinema && !s.hide
  return (
    <main
      data-theme={s.theme}
      className={
        (s.reduced ? 'reduced ' : '') +
        (s.pause ? 'paused ' : '') +
        (s.cinema ? 'movie ' + (s.portrait ? 'portrait ' : '') : '') +
        'mode' +
        s.mod
      }
    >
      <div className="stage">
        <canvas ref={ref} id="space" />
        <Pins />
        {s.mod === 6 &&
          !s.cinema &&
          s.webgl &&
          codes.map((v, i) => (
            <button
              key={i}
              id={'planet' + i}
              className={'planet ' + (s.focusAsset === i ? 'gold' : '')}
              onClick={() => set({ focusAsset: i })}
            >
              {v} · {s.weights[i]}%
            </button>
          ))}
      </div>
      {!s.ready && <div id="load">A U R O R A</div>}
      {!s.webgl && <div className="notice">WebGL 2 unavailable · 2D analysis active</div>}
      {s.intro && s.ready && (
        <div className="intro">
          <div className="dawn" />
          <Brand />
          <button onClick={() => set({ intro: false })}>
            Skip intro <ChevronRight size={16} />
          </button>
        </div>
      )}
      {s.ready && !s.intro && !s.cinema && (
        <div className={'interface ' + (s.chat ? 'chatting ' : '') + (s.hide ? 'minimal' : '')}>
          <Header />
          <Sides />
          <Dock />
          {s.mod < 2 && (
            <div className="mobileTape glass">
              {quotes.slice(0, 7).map(([name, , delta], i) => (
                <button
                  key={i}
                  onClick={() => {
                    navigate(2)
                    set({ asset: i })
                  }}
                >
                  {name}
                  <b className={delta > 0 ? 'up' : 'down'}>{pct(delta)}</b>
                </button>
              ))}
            </div>
          )}
          <PortfolioLink />
          <Tape />
          <button className="copilot" onClick={() => set({ chat: !s.chat })}>
            <Orb />
            AI Copilot
          </button>
        </div>
      )}
      {s.webgl && s.ready && !s.cinema && !s.intro && (s.hide || ![2, 3].includes(s.mod)) && <Tools />}
      {s.cinema && <Film brand={<Brand />} />}
      {visible && s.chat && (
        <Suspense>
          <Assistant />
        </Suspense>
      )}
      {s.dialog && <Dialog />}
      {s.toast && <div className="notice">{s.toast}</div>}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
