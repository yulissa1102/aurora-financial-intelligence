import { useState, useEffect, useRef } from 'react'
import { Mic, ArrowUp, X, Volume2, VolumeX } from 'lucide-react'
import { set, useApp } from '../store'
import { execute, intent, snapshot, gdpComparison } from '../finance/commands'
import { climate } from '../data/climate'
import { Bars } from './Chart'
export function Compare() {
  const { countries, real } = useApp()
  const selected = countries.filter((n) => climate(n, 2).length)
  const data = real ? gdpComparison(selected) : null
  return (
    <section className="glass scroll">
      <h3>
        Country comparison
        <button title="Close" onClick={() => set({ countries: [] })}>
          <X size={15} />
        </button>
      </h3>
      <h2>{countries.join(' / ')}</h2>
      {selected.length ? (
        <>
          <small>
            {data
              ? 'World Bank GDP · ' + data.year + ' · USD tn'
              : 'Climate exposure · 2°C · simulated %'}
          </small>
          <Bars names={selected} values={data?.values || selected.map((n) => climate(n, 2)[7])} />
          {selected.map((n, i) => (
            <div className="pair" key={n}>
              {n}
              <b>{data ? data.values[i].toFixed(2) : climate(n, 2)[7].toFixed(1) + '%'}</b>
            </div>
          ))}
        </>
      ) : (
        <p>No dataset for this country.</p>
      )}
    </section>
  )
}
const prompts = [
  'Compare China, Australia and the United States',
  'What if rates rise by 100 basis points?',
  'Show the 2020 market crash',
  'Visualise my portfolio risk',
  '对比澳大利亚和中国的气候风险',
]
type Message = { role: 'user' | 'assistant'; content: string }
type SpeechInput = {
  lang: string
  start: () => void
  abort: () => void
  onresult: (e: { results: { transcript: string }[][] }) => void
  onend: () => void
  onerror: () => void
}
const Speech =
  (window as unknown as Record<string, new () => SpeechInput>).SpeechRecognition ||
  (window as unknown as Record<string, new () => SpeechInput>).webkitSpeechRecognition
export default function Assistant() {
  const [history, messages] = useState<Message[]>([]),
    [q, text] = useState(''),
    [remote, cloud] = useState(false),
    [voice, speak] = useState(false),
    [cn, language] = useState(false)
  const { orb } = useApp()
  const scroll = useRef<HTMLDivElement>(null),
    recognizer = useRef<SpeechInput | null>(null)
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => cloud(d.assistant))
      .catch(() => {})
    return () => {
      recognizer.current?.abort()
      if (voice) window.speechSynthesis?.cancel()
      set({ orb: 'Idle' })
    }
  }, [voice])
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight
  }, [history, orb])
  async function send(input: string) {
    if (!input.trim() || orb === 'Thinking') return
    text('')
    const zh = /[\u4e00-\u9fff]/.test(input)
    const next: Message[] = [...history, { role: 'user', content: input }]
    messages(next)
    set({ orb: 'Thinking' })
    let result = '',
      cmd = intent(input)
    if (remote)
      try {
        const r = await fetch('/api/copilot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ history: next.slice(-8), context: snapshot() }),
          signal: AbortSignal.timeout(22000),
        })
        if (!r.ok) throw Error()
        const answer = await r.json()
        cmd = answer.command
        result = answer.text + '\n'
      } catch {
        result = 'Local fallback · '
      }
    try {
      if (!result || cmd.action !== 'answer' || result === 'Local fallback · ')
        result += await execute(cmd, zh)
    } catch {
      result = zh ? '指令校验失败。' : 'Unsupported command. No action taken.'
    }
    messages([...next, { role: 'assistant', content: result }])
    set({ orb: 'Idle' })
    if (voice && window.speechSynthesis) {
      const utter = new SpeechSynthesisUtterance(result)
      utter.lang = zh ? 'zh-CN' : 'en-AU'
      utter.onend = utter.onerror = () => set({ orb: 'Idle' })
      set({ orb: 'Speaking' })
      speechSynthesis.speak(utter)
    }
  }
  function listen() {
    if (orb === 'Listening') {
      recognizer.current?.abort()
      return
    }
    const r = new Speech()
    recognizer.current = r
    r.lang = cn ? 'zh-CN' : 'en-AU'
    r.onresult = (e) => text(e.results[0][0].transcript)
    r.onerror = r.onend = () => set({ orb: 'Idle' })
    set({ orb: 'Listening' })
    r.start()
  }
  return (
    <section className="chat glass">
      <h3>
        AURORA Copilot
        <button title="Close copilot" onClick={() => set({ chat: false })}>
          <X size={17} />
        </button>
      </h3>
      <small>
        {remote ? 'OpenAI · messages & analysis sent to backend' : 'Local Demo Assistant'} · {orb}
      </small>
      <div className="grow scroll" ref={scroll}>
        {!history.length && (
          <>
            <p>Explore a market, test a scenario or review your allocation.</p>
            {prompts.map((p) => (
              <button className="prompt" key={p} onClick={() => send(p)}>
                {p}
              </button>
            ))}
          </>
        )}
        {history.map((x, i) => (
          <p className={x.role} key={i}>
            {x.content}
          </p>
        ))}
      </div>
      <small>Demo unless sourced · educational use</small>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          send(q)
        }}
      >
        <input
          aria-label="Ask Copilot"
          placeholder="Ask AURORA…"
          value={q}
          onChange={(e) => text(e.target.value)}
          className="grow"
          maxLength={1200}
        />
        {Speech && (
          <>
            <button type="button" title="Voice language" onClick={() => language(!cn)}>
              {cn ? '中' : 'EN'}
            </button>
            <button title="Dictate via browser speech service" type="button" onClick={listen}>
              <Mic size={16} />
            </button>
          </>
        )}
        {'speechSynthesis' in window && (
          <button title="Speak answers" type="button" onClick={() => speak(!voice)}>
            {voice ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
        )}
        <button title="Send" disabled={orb === 'Thinking'}>
          <ArrowUp size={18} />
        </button>
      </form>
    </section>
  )
}
