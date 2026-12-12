import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handInput, readHand } from '../src/engine/handInput'
import { fixture } from './handFixture'

test('pose classification respects aspect ratio, handedness and finger identity', () => {
  for (const aspect of [4 / 3, 16 / 9, 0.75]) {
    for (const pose of ['palm', 'victory', 'thumb', 'index', 'pinch', 'joined', 'fist']) {
      const hand = fixture(pose, 0.5, 0.5, aspect)
      const expected = ['palm', 'victory', 'thumb'].includes(pose) ? pose : 'neutral'
      for (const sign of [-1, 1]) {
        assert.equal(
          readHand(
            hand.map((p) => ({ x: 0.5 + (p.x - 0.5) * sign, y: p.y })),
            aspect,
          )?.pose,
          expected,
          pose,
        )
      }
    }
  }
  assert.equal(readHand([], 1), null)
})
function scenario() {
  const tracker = handInput()
  let time = 0
  const sample = (pose: string, x = 0.5, delay = 80) =>
    tracker.update(pose ? [fixture(pose, x)] : [], (time += delay), 4 / 3)
  const hold = (pose: string, n: number, x = 0.5) => Array.from({ length: n }, () => sample(pose, x))
  const actions = (pose: string, n: number) =>
    hold(pose, n)
      .map((f) => f.action)
      .filter(Boolean)
  return { tracker, sample, hold, actions }
}
test('only a sustained V after an open palm selects, with the aim locked', () => {
  const { sample, hold, actions } = scenario()
  assert.deepEqual(actions('victory', 10), [])
  const aim = hold('palm', 5, 0.41).at(-1)!.point
  assert.ok(aim)
  for (const f of hold('victory', 5, 0.62)) {
    assert.deepEqual(f.point, aim)
    assert.equal(f.action, undefined)
  }
  assert.equal(sample('victory').action, 'select')
  assert.deepEqual(actions('victory', 18), [])
  assert.deepEqual(actions('thumb', 12), [])
  hold('palm', 5)
  assert.deepEqual(actions('victory', 10), ['select'])
})
test('thumb up toggles once per deliberate hold with a fresh open palm between holds', () => {
  const { actions, hold } = scenario()
  hold('palm', 5)
  assert.deepEqual(actions('thumb', 9), [])
  assert.deepEqual(actions('thumb', 18), ['pause'])
  hold('palm', 5)
  assert.deepEqual(actions('thumb', 10), ['pause'])
})
test('fist, one finger, pinch, tracking loss and partial poses do not activate', () => {
  const { actions, hold, sample } = scenario()
  for (const pose of ['fist', 'index', 'pinch', 'joined']) {
    hold('palm', 5)
    assert.deepEqual(actions(pose, 18), [])
  }
  hold('palm', 5)
  hold('victory', 4)
  sample('')
  assert.deepEqual(actions('victory', 8), [])
  hold('palm', 5)
  hold('thumb', 6)
  sample('thumb', 0.5, 500)
  assert.deepEqual(actions('thumb', 12), [])
})
test('calibration, two-hand zoom, wrist rotation and swipes stay separate', () => {
  const { tracker, hold, sample } = scenario()
  assert.equal(tracker.calibrate(), false)
  hold('palm', 5, 0.25)
  assert.equal(tracker.calibrate(), true)
  assert.ok(Math.abs(sample('palm', 0.25).point!.x - 0.5) < 1e-7)
  assert.equal(sample('palm', 0.65).action, 'next')
  const camera = handInput()
  const pair = (x: number, t: number) =>
    camera.update([fixture('palm', x), fixture('palm', 1 - x)], t, 4 / 3)
  assert.equal(pair(0.4, 100).zoom, 1)
  assert.ok(pair(0.3, 180).zoom! > 1)
  assert.ok(pair(0.4, 260).zoom! < 1)
  for (const t of [340, 420, 500]) camera.update([fixture('palm')], t, 4 / 3)
  const hand = fixture('palm')
  hand[0].x -= 0.04
  assert.ok(camera.update([hand], 580, 4 / 3).rotation! > 0)
})
test('a brief uncertain frame or a slow render cannot complete a hold early', () => {
  const { hold, sample } = scenario()
  hold('palm', 5)
  hold('victory', 3)
  assert.equal(sample('index').status, 'Hold steady')
  assert.equal(sample('victory', 0.5, 300).action, undefined)
  assert.equal(sample('victory').action, undefined)
  assert.equal(sample('victory').action, 'select')
})
