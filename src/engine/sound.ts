import { useApp, get } from '../store'
let ctx: AudioContext | undefined,
  master: GainNode,
  hover = 0
function tone(f: number, d: number, vol: number, end = f) {
  if (!ctx || !get().sound) return
  const t = ctx.currentTime,
    osc = ctx.createOscillator(),
    g = ctx.createGain()
  osc.frequency.setValueAtTime(f, t)
  osc.frequency.exponentialRampToValueAtTime(end, t + d)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.24, d / 4))
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  osc.connect(g)
  g.connect(master)
  osc.start()
  osc.stop(t + d)
}
function init() {
  ctx = new AudioContext()
  master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  for (const f of [55, 82.41, 110.18]) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain()
    gain.gain.value = 0.046
    osc.frequency.value = f
    osc.connect(gain)
    gain.connect(master)
    osc.start()
  }
}
export function soundSystem() {
  const unsubscribe = useApp.subscribe((s, p) => {
    if (s.sound && !ctx) init()
    if (!ctx) return
    if (s.sound !== p.sound || s.volume !== p.volume)
      master.gain.setTargetAtTime(s.sound ? s.volume : 0, ctx.currentTime, 0.06)
    if (s.sound && ctx.state === 'suspended') ctx.resume()
    if (s.aim !== p.aim) tone(96, 1.65, 0.12, 220)
    if (s.real !== p.real) tone(440, 0.46, 0.06, 660)
    if (s.shock !== p.shock || (s.film >= 28 && p.film < 28)) tone(105, 2.6, 0.49, 30)
    if (s.cinema && Math.floor(s.film / 3) !== Math.floor(p.film / 3)) {
      const f = [110, 146.83, 130.81, 98][Math.floor(s.film / 6) % 4]
      for (const h of [1, 1.5, 2.25, 3]) tone(f * h, 5.2, 0.09 / h)
    }
  })
  const click = () => {
    if (!get().recording) tone(642, 0.18, 0.045, 405)
  }
  document.addEventListener('click', click)
  const over = (e: Event) => {
    if (get().recording) return
    if ((e.target as Element).closest('button') && Date.now() - hover > 200) {
      hover = Date.now()
      tone(780, 0.11, 0.018, 830)
    }
  }
  document.addEventListener('pointerover', over)
  return () => {
    unsubscribe()
    document.removeEventListener('pointerover', over)
    document.removeEventListener('click', click)
    ctx?.close()
    ctx = undefined
  }
}

// Only the app's synthesizer is routed to the recorder. No input device is requested.
export function attachScore(stream: MediaStream) {
  if (!ctx || !get().sound) return () => {}
  const bus = ctx.createMediaStreamDestination()
  master.connect(bus)
  bus.stream.getAudioTracks().forEach((track) => stream.addTrack(track))
  return () => master.disconnect(bus)
}
