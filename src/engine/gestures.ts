import { get, set, notify, navigate, controls } from '../store'
import type { HandLandmarker } from '@mediapipe/tasks-vision'
import { handInput, type HandPoints } from './handInput'

let stop = () => {}
let input: ReturnType<typeof handInput> | undefined
export const calibrate = () => {
  notify(input?.calibrate() ? 'Palm centre calibrated' : 'Hold one palm open before calibrating')
}

// A projected city is small and can drift as the globe turns. Snap only on
// the globe, never through a panel, and retain the button during confirmation.
function targetAt(x: number, y: number) {
  const el = document.elementFromPoint(x, y)
  if (el?.id !== 'space') return el?.closest('button') ?? null
  let target: Element = el
  let best = 24
  for (const pin of document.querySelectorAll<HTMLButtonElement>('.pin')) {
    const rect = pin.getBoundingClientRect()
    if (!rect.width) continue
    const px = rect.x + rect.width / 2,
      py = rect.y + rect.height / 2
    const delta = Math.hypot(px - x, py - y)
    if (delta < best && document.elementFromPoint(px, py)?.closest('.pin') === pin) {
      best = delta
      target = pin
    }
  }
  return target
}
export function closeCamera() {
  const cleanup = stop
  stop = () => {}
  cleanup()
  set({ gesture: false })
}
export function openCamera() {
  closeCamera()
  set({ gesture: true, dialog: '' })
  let camera: MediaStream | undefined,
    model: HandLandmarker | undefined,
    frame = 0,
    closed = false
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  const tracker = handInput()
  input = tracker
  let last = 0
  let target: Element | null = null
  let pinCapture = false
  const highlight = (el: Element | null) => {
    if (el === target) return
    target?.removeAttribute('data-hand-target')
    target = el
    target?.setAttribute('data-hand-target', '')
  }
  const hint = document.createElement('button'),
    pointer = document.createElement('div')
  hint.className = 'gestureHint'
  hint.textContent = 'Starting camera · Close ×'
  hint.onclick = closeCamera
  pointer.className = 'pointer'
  pointer.hidden = true
  pointer.setAttribute('aria-hidden', 'true')
  document.body.append(hint, pointer)
  stop = () => {
    closed = true
    input = undefined
    highlight(null)
    cancelAnimationFrame(frame)
    camera?.getTracks().forEach((t) => t.stop())
    video.srcObject = null
    model?.close()
    hint.remove()
    pointer.remove()
    window.removeEventListener('pagehide', closeCamera)
  }
  window.addEventListener('pagehide', closeCamera)
  function process(hands: HandPoints[], t: number) {
    const frame = tracker.update(hands, t, video.videoWidth / video.videoHeight)
    const { action, point, progress } = frame
    const s = get()
    const explore = !s.dialog && !s.cinema && !s.chat
    if (explore && frame.zoom) controls.zoom(frame.zoom)
    if (explore && frame.rotation) controls.rotate(frame.rotation)
    if (action === 'pause') {
      if (s.cinema && s.film >= 60) controls.seek(0)
      set({ pause: !s.pause })
      notify(s.pause ? 'Resumed' : 'Paused')
    }
    if (explore && (action === 'next' || action === 'previous'))
      navigate((s.mod + (action === 'next' ? 1 : 6)) % 7)
    pointer.hidden = !point
    if (!point) {
      highlight(null)
      pinCapture = false
      return frame.status
    }
    const px = Math.max(2, Math.min(innerWidth - 2, point.x * innerWidth))
    const py = Math.max(2, Math.min(innerHeight - 2, point.y * innerHeight))
    if (!pinCapture) highlight(targetAt(px, py))
    pinCapture = progress !== undefined
    pointer.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0) translate(-50%,-50%)'
    pointer.style.setProperty('--progress', (progress ?? 0) * 360 + 'deg')
    pointer.classList.toggle('holding', progress !== undefined)
    if (action === 'select') {
      const selected = target
      highlight(null)
      if (selected?.id === 'space' && explore && document.elementFromPoint(px, py) === selected)
        controls.geo(px, py)
      else if (
        selected instanceof HTMLButtonElement &&
        selected.isConnected &&
        selected.getClientRects().length &&
        !selected.disabled
      )
        selected.click()
      else return 'No target · Open palm'
    }
    const label = target?.classList.contains('pin')
      ? target.getAttribute('aria-label')?.split(' · ')[0]
      : null
    return (
      frame.status +
      (label ? ' · ' + label : '') +
      (progress !== undefined && progress < 1 ? ' · ' + Math.round(progress * 100) + '%' : '')
    )
  }
  function tick(t: number) {
    if (closed) return
    if (model && t - last > 55 && video.readyState >= 2) {
      last = t
      try {
        hint.textContent = process(model.detectForVideo(video, t).landmarks, t) + ' · Close ×'
      } catch {
        closeCamera()
        notify('Hand tracking stopped')
        return
      }
    }
    if (!closed) frame = requestAnimationFrame(tick)
  }
  ;(async () => {
    const { HandLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')
    const files = await FilesetResolver.forVisionTasks('/wasm')
    if (closed) return
    model = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: '/hand_landmarker.task' },
      runningMode: 'VIDEO',
      numHands: 2,
    })
    if (closed) {
      model.close()
      return
    }
    camera = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 },
      audio: false,
    })
    if (closed) {
      camera.getTracks().forEach((t) => t.stop())
      return
    }
    video.srcObject = camera
    await video.play()
    if (!closed) frame = requestAnimationFrame(tick)
  })().catch(() => {
    if (!closed) {
      closeCamera()
      notify('Check camera access and run npm run setup:gestures for the local model')
    }
  })
}
