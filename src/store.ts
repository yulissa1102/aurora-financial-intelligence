import { create } from 'zustand'
import { cities } from './data/markets'
export const modules = [
  'Overview',
  'Capital Flows',
  'Markets',
  'Time Machine',
  'Scenario Lab',
  'Climate Intelligence',
  'Portfolio Galaxy',
]
export const themes = ['Midnight Gold', 'Arctic Intelligence', 'Black Emerald']
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || localStorage.reduced === 'true'
const initial = {
  event: 2,
  mod: 0,
  theme: Number(localStorage.theme) || 0,
  reduced,
  intro: !reduced && location.search !== '?skip',
  ready: false,
  webgl: true,
  pause: false,
  auto: !reduced,
  hide: false,
  cinema: false,
  film: 0,
  letter: true,
  recording: false,
  portrait: innerHeight > innerWidth,
  left: true,
  right: true,
  flow: true,
  labels: true,
  borders: false,
  kind: -1,
  quality: 'AUTO',
  sound: false,
  volume: 0.22,
  city: -1,
  peer: -1,
  asset: 0,
  dialog: '',
  orb: 'Idle',
  chat: false,
  gesture: false,
  toast: '',
  countries: [] as string[],
  aim: { lat: 14, lon: 116, zoom: 1 },
  vix: 16.24,
  shock: 0,
  origin: 0,
  stress: 0,
  layer: -1,
  temp: 2,
  focusAsset: -1,
  shocks: [0, 0, 0, 0, 0, 0],
  runs: 10000,
  weights: [22, 13, 9, 7, 14, 9, 6, 8, 5, 7],
  real: false,
}
export const useApp = create(() => initial)
export const set = (patch: Partial<typeof initial>) => useApp.setState(patch)
export const get = useApp.getState
export const aim = (lat: number, lon: number, zoom = 1) => set({ aim: { lat, lon, zoom } })
export const reset = () => {
  aim(14, 116)
  set({ city: -1, peer: -1, countries: [], focusAsset: -1 })
}
export function selectCity(city: number) {
  const c = cities[city]
  if (!c) return
  if (get().mod === 1 && get().city >= 0 && get().city !== city) {
    set({ peer: city, right: true })
    return
  }
  aim(c.lat, c.lon, 1.14)
  set({
    city,
    auto: false,
    right: true,
    peer: -1,
    countries: [],
    mod: [0, 1, 5].includes(get().mod) ? get().mod : 1,
  })
}
export function navigate(mod: number) {
  set({
    mod,
    pause: false,
    dialog: '',
    left: true,
    right: true,
    hide: false,
    city: -1,
    peer: -1,
    kind: -1,
    countries: [],
    layer: mod === 5 ? 0 : -1,
    stress: 0,
    shocks: [0,0,0,0,0,0],
    vix: 16.24,
    focusAsset: -1,
  })
  reset()
}
export function theme(n = (get().theme + 1) % 3) {
  localStorage.theme = n
  set({ theme: n })
}
export function cinema(on = true) {
  if (!get().webgl) {
    notify('Cinematic mode requires WebGL 2')
    return
  }
  set({ cinema: on, film: 0, dialog: '', intro: false, pause: false, chat: false, hide: false })
  if (!on) reset()
}
export function fullscreen() {
  ;(document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.()
  )?.catch(() => notify('Fullscreen is unavailable in this browser'))
}
let timer: number
export function notify(toast: string) {
  set({ toast })
  clearTimeout(timer)
  timer = window.setTimeout(() => set({ toast: '' }), 3300)
}
export const controls = {
  zoom: (_n: number) => {},
  rotate: (_n: number) => {},
  seek: (_t: number) => {},
  geo: (_x: number, _y: number) => {},
}
