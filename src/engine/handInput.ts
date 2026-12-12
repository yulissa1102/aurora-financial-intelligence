// HandLandmarker normalises x and y by image width and height separately.
export type HandPoints = ReadonlyArray<{ x: number; y: number }>
export type Pose = 'palm' | 'victory' | 'thumb' | 'neutral'
export const holdMs = { victory: 400, thumb: 700 }
type Point = { x: number; y: number }
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export function readHand(points: HandPoints, aspect: number) {
  const p = points.map(({ x, y }) => ({ x: x * aspect, y }))
  if (p.length < 21 || p.some(({ x, y }) => !Number.isFinite(x + y))) return null
  const d = (a: number, b: number) => distance(p[a], p[b])
  const size = Math.max(d(0, 9), d(5, 17))
  if (size < 0.045) return null
  const centre = [0, 5, 9, 13, 17].reduce(
    (v, i) => ({ x: v.x + points[i].x / 5, y: v.y + points[i].y / 5 }),
    { x: 0, y: 0 },
  )
  const tilt = Math.atan2(p[9].x - p[0].x, p[0].y - p[9].y)
  // Check which fingers are extended, not just their count. A folded
  // fingertip can still be far from the wrist in a side-on hand.
  const extended = [8, 12, 16, 20].map(
    (i) => d(i, 0) > d(i - 2, 0) + size * 0.14 && d(i, i - 3) > d(i - 2, i - 3) * 1.38,
  )
  const [index, middle, ring, little] = extended
  const v = index && middle && !ring && !little && d(8, 12) > 0.31 * size
  const thumb =
    !extended.some(Boolean) &&
    p[2].y - p[4].y > 0.49 * size &&
    p[4].y <
      Math.min(...[5, 6, 8, 9, 10, 12, 13, 14, 16, 17, 18, 20].map((i) => p[i].y)) - 0.16 * size &&
    Math.abs(p[2].x - p[4].x) < (p[2].y - p[4].y) * 0.85 &&
    d(4, 5) > 0.39 * size
  const pose: Pose = extended.every(Boolean) ? 'palm' : v ? 'victory' : thumb ? 'thumb' : 'neutral'
  return { pose, centre, tilt }
}

type Action = 'select' | 'pause' | 'next' | 'previous'
type Frame = {
  status: string
  progress?: number
  point?: Point
  action?: Action
  zoom?: number
  rotation?: number
}

// All timers are based on frame timestamps, independent of the inference rate.
export function handInput() {
  let last = 0,
    armed = false,
    active = false,
    lastPalm = -Infinity,
    started = 0,
    uncertain = 0,
    until = 0
  let prior: Pose = 'neutral',
    gap = 0,
    angle = 0
  let cursor: Point | undefined
  let offset = { x: 0, y: 0 }
  let swipe: (Point & { time: number })[] = []
  function reset() {
    armed = active = false
    gap = 0
    cursor = undefined
    swipe = []
    prior = 'neutral'
    uncertain = 0
  }
  function point() {
    if (!cursor) return
    // Map the comfortable middle part of the camera view to the full screen.
    const map = (n: number) => Math.max(0, Math.min(1, 0.5 + (n - 0.5) * 1.5))
    return { x: map(1 - cursor.x + offset.x), y: map(cursor.y + offset.y) }
  }
  function update(hands: HandPoints[], time: number, aspect: number): Frame {
    const dt = time - last
    last = time
    if (dt > 450 || dt < 0) reset()
    const hand = hands[0] && readHand(hands[0], aspect)
    if (!hand) {
      reset()
      return { status: 'Show open palm' }
    }
    const { pose, centre, tilt } = hand
    if (hands.length > 1) {
      const other = readHand(hands[1], aspect)
      const previousGap = gap
      reset()
      if (other?.pose !== 'palm' || pose !== 'palm') return { status: 'Use two open palms to zoom' }
      gap = distance(centre, other.centre)
      return { status: 'Two-hand zoom', zoom: previousGap ? Math.exp((gap - previousGap) * 2.4) : 1 }
    }
    gap = 0
    // A single noisy landmark frame may interrupt a hold. Freeze its progress,
    // never count unseen time and still cancel immediately on lost tracking.
    if (armed && (prior === 'victory' || prior === 'thumb')) {
      if (pose === 'neutral' && uncertain + dt <= 115) {
        uncertain += dt
        started += dt
        return {
          status: 'Hold steady',
          point: point(),
          progress: Math.min(1, (time - started) / holdMs[prior]),
        }
      }
      if (pose === prior) started += Math.max(0, dt - 120)
    }
    uncertain = 0
    if (pose !== prior) {
      prior = pose
      started = time
      angle = tilt
      swipe = []
    }
    if (pose === 'palm') {
      lastPalm = time
      if (time - started >= 140 && time >= until) armed = active = true
      if (!armed) return { status: 'Hold palm open' }
      const alpha = 1 - Math.exp(-Math.max(dt, 1) / 78)
      if (!cursor) cursor = { ...centre }
      else {
        cursor.x += (centre.x - cursor.x) * alpha
        cursor.y += (centre.y - cursor.y) * alpha
      }
      swipe = swipe.filter((p) => time - p.time <= 340)
      swipe.push({ ...centre, time })
      const dx = centre.x - swipe[0].x,
        dy = centre.y - swipe[0].y
      if (armed && Math.abs(dx) > 0.37 && Math.abs(dy) < 0.115) {
        until = time + 1000
        reset()
        return { status: 'Switch module', action: dx > 0 ? 'next' : 'previous' }
      }
      const change = tilt - angle
      let rotation = 0
      if (Math.abs(change) > 0.12) {
        if (Math.abs(change) < 0.66) rotation = change * 97
        angle = tilt
      }
      return { status: rotation ? 'Rotate' : 'Palm · V to select', point: point(), rotation }
    }
    if (!active) return { status: 'Open palm to activate' }
    if (!armed) return { status: 'Open palm to rearm' }
    // Freeze the last aim while fingers fold. Never act on an old or missing hand.
    if (started - lastPalm > 1150 || (pose === 'neutral' && time - lastPalm > 1150)) {
      reset()
      return { status: 'Open palm to activate' }
    }
    if (pose === 'neutral') return { status: 'Open palm · V · Thumb up', point: point() }
    const progress = Math.min(1, (time - started) / holdMs[pose])
    const select = pose === 'victory'
    if (progress < 1)
      return {
        status: select ? 'V · Hold to select' : 'Thumb up · Hold to toggle',
        point: point(),
        progress,
      }
    armed = false
    until = time + 380
    return {
      status: select ? 'Selected' : 'Playback',
      point: point(),
      progress: 1,
      action: select ? 'select' : 'pause',
    }
  }
  return {
    update,
    calibrate() {
      if (!cursor || prior !== 'palm') return false
      offset = { x: cursor.x - 0.5, y: 0.5 - cursor.y }
      return true
    },
  }
}
