import { attachScore } from './sound'
import * as T from 'three'
import { get, set, notify, controls } from '../store'
let recorder: MediaRecorder | undefined
let screen: HTMLCanvasElement | undefined
let nextShot = false,
  last = 0
export const screenshot = () => {
  nextShot = true
}
function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = url
  a.download = 'AURORA-' + name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
export function record() {
  if (recorder) {
    if (recorder.state !== 'inactive') recorder.stop()
    return
  }
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
    notify('Video capture unavailable')
    return
  }
  const portrait = get().portrait
  screen = document.createElement('canvas')
  screen.width = portrait ? 1080 : 1920
  screen.height = portrait ? 1920 : 1080
  const chunks: Blob[] = []
  let stream: MediaStream | undefined
  let release = () => {}
  const cleanup = () => {
    stream?.getTracks().forEach((t) => t.stop())
    release()
    screen = undefined
    recorder = undefined
    set({ recording: false })
  }
  try {
    stream = screen.captureStream(30)
    release = attachScore(stream)
    const vp9 = stream.getAudioTracks().length ? 'video/webm;codecs=vp9,opus' : 'video/webm;codecs=vp9'
    const mimeType = [vp9, 'video/webm', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t))
    const active = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 10000000 })
    recorder = active
    active.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    active.onerror = () => notify('Recording interrupted by the browser')
    active.onstop = () => {
      const type = active.mimeType || chunks[0]?.type || 'video/webm'
      if (chunks.length)
        save(new Blob(chunks, { type }), 'film.' + (type.includes('mp4') ? 'mp4' : 'webm'))
      else notify('No frames captured. Play the film and try again.')
      cleanup()
    }
    if (get().film >= 59.9) controls.seek(0)
    last = 0
    active.start(1000)
    set({ recording: true, pause: false })
  } catch {
    cleanup()
    notify('No supported recording codec')
  }
}
export function capture(renderer: T.WebGLRenderer, draw: () => void, film: number) {
  const s = get()
  if (!s.cinema || film >= 60) {
    if (recorder && recorder.state !== 'inactive') recorder.stop()
    if (!s.cinema) {
      nextShot = false
      return
    }
    if (!nextShot) return
  } else if (recorder && recorder.state !== 'inactive') {
    if (s.pause && recorder.state === 'recording') recorder.pause()
    if (!s.pause && recorder.state === 'paused') recorder.resume()
    if (s.pause && !nextShot) return
  }
  if (!nextShot && (!screen || performance.now() - last < 32)) return
  last = performance.now()
  const target = nextShot ? document.createElement('canvas') : screen!
  if (nextShot) {
    target.width = s.portrait ? 2160 : 3840
    target.height = s.portrait ? 3840 : 2160
  }
  const w = target.width,
    h = target.height,
    ctx = target.getContext('2d')!
  const size = renderer.getSize(new T.Vector2()),
    ratio = renderer.getPixelRatio()
  if (nextShot) {
    renderer.setPixelRatio(1)
    renderer.setSize(w, h, false)
    draw()
  }
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, w * 0.75)
  bg.addColorStop(0, '#0e223d')
  bg.addColorStop(1, '#03060b')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(renderer.domElement, 0, 0, w, h)
  const scale = Math.min(w, h) / 1080
  // Project the interactive DOM labels into the recording without capturing the screen.
  if (film >= 8 && film < 45.4) {
    const bounds = renderer.domElement.getBoundingClientRect()
    const factor = w / bounds.width
    ctx.save()
    ctx.font = '500 ' + Math.round(19 * scale) + 'px "Inter Variable", sans-serif'
    for (const marker of document.querySelectorAll<HTMLElement>('.pin.major')) {
      if (marker.style.display === 'none') continue
      const b = marker.getBoundingClientRect()
      const x = (b.x + b.width / 2 - bounds.x) * factor,
        y = (b.y + b.height / 2 - bounds.y) * factor
      const radius = scale * 5.6
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.shadowBlur = 18 * scale
      ctx.shadowColor = film >= 28 && film < 38 ? '#ff5f55' : '#ffad2b'
      ctx.fillStyle = '#fff3c2'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(x, y, radius * 1.95, 0, Math.PI * 2)
      ctx.strokeStyle = '#ffcf89'
      ctx.lineWidth = scale
      ctx.stroke()
      const label = marker.querySelector('span')!
      const rect = label.getBoundingClientRect()
      ctx.fillStyle = '#fff'
      ctx.shadowBlur = 5 * scale
      ctx.shadowColor = 'black'
      const xx = (rect.x - bounds.x) * factor,
        yy = (rect.y + rect.height * 0.76 - bounds.y) * factor
      if (yy < h * 0.86 && xx > 0 && xx < w - 80 * scale)
        ctx.fillText(label.firstChild?.textContent || '', xx, yy)
    }
    ctx.restore()
  }
  if (s.letter && !s.portrait) {
    ctx.fillStyle = 'black'
    ctx.fillRect(0, 0, w, h * 0.07)
    ctx.fillRect(0, h * 0.93, w, h * 0.07)
  }
  ctx.save()
  ctx.scale(scale, scale)
  if (film >= 55 || (film >= 4 && film < 8)) {
    const alpha = Math.min(1, film >= 55 ? film - 55 : Math.min(film - 4, 8 - film) * 1.6)
    ctx.globalAlpha = alpha
    if (film < 8) {
      const glow = ctx.createRadialGradient(
        w / scale / 2,
        h / scale / 2,
        20,
        w / scale / 2,
        h / scale / 2,
        530,
      )
      glow.addColorStop(0, 'rgba(1,5,12,0.94)')
      glow.addColorStop(1, 'rgba(2,5,12,0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w / scale, h / scale)
    }
    ctx.shadowBlur = 14
    ctx.shadowColor = '#000'
    ctx.fillStyle = '#f4d8a8'
    ctx.textAlign = 'center'
    ctx.font = '500 104px "Cormorant Garamond"'
    ctx.fillText('A U R O R A', w / scale / 2, h / scale / 2)
    ctx.font = '30px Inter, sans-serif'
    ctx.fillText(
      film >= 55 ? 'Finance. Intelligence. Beyond.' : 'Global Financial Intelligence',
      w / scale / 2,
      h / scale / 2 + 70,
    )
    if (film >= 55) {
      ctx.font = '24px sans-serif'
      ctx.fillText('Designed & Developed by Yulissa Zhang', w / scale / 2, h / scale / 2 + 144)
    }
  } else {
    const copy = document.querySelector<HTMLElement>('.filmCopy')
    const title = copy?.firstChild?.textContent || ''
    const foot = copy?.querySelector('div')?.textContent || ''
    ctx.save()
    ctx.translate(60, h / scale - 180)
    ctx.shadowColor = 'black'
    ctx.shadowBlur = 8
    ctx.font = '500 56px "Cormorant Garamond", serif'
    ctx.fillStyle = '#f4d8a8'
    ctx.fillText(title, 0, 0)
    ctx.font = '22px "IBM Plex Mono",monospace'
    ctx.fillStyle = '#e8edf4'
    ctx.fillText(foot + (title ? '   /   SIMULATED' : ''), 0, 44)
    const path = copy?.querySelector('path[stroke]')?.getAttribute('d')
    if (path) {
      ctx.translate(8, -106)
      ctx.scale(3, 1.95)
      ctx.lineWidth = 0.9
      ctx.strokeStyle = film < 28 ? '#43d9a3' : '#f26b7a'
      ctx.stroke(new Path2D(path))
    }
    ctx.restore()
  }
  ctx.restore()
  if (nextShot) {
    target.toBlob((b) => b && save(b, '4K.png'))
    nextShot = false
    renderer.setSize(size.x, size.y, false)
    renderer.setPixelRatio(ratio)
    draw()
  }
}
