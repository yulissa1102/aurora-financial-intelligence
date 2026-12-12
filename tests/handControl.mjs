import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fixture } from './handFixture.ts'
import sharp from 'sharp'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
p.setDefaultTimeout(9000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 500))
})
const delay = (ms) => p.waitForTimeout(ms)
const pose = async (name, x = 0.5, y = 0.5) =>
  p.evaluate(
    (hand) => {
      window.joints = [hand]
    },
    fixture(name, x, y),
  )
const waitHint = (s) => p.locator('.gestureHint').filter({ hasText: s }).waitFor()
try {
  await p.route('**/@mediapipe_tasks-vision.js*', (r) =>
    r.fulfill({
      contentType: 'application/javascript',
      body: `
 export const FilesetResolver={forVisionTasks:async()=>({})}
 export const HandLandmarker={createFromOptions:async()=>({
 detectForVideo:()=>({landmarks:window.joints}),close(){}})}
 `,
    }),
  )
  await p.addInitScript(() => {
    window.joints = []
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas')
      canvas.width = 640
      canvas.height = 480
      const ctx = canvas.getContext('2d')
      const stream = canvas.captureStream(16)
      window.gestureTrack = stream.getVideoTracks()[0]
      const interval = setInterval(() => {
        if (stream.active) ctx.fillRect(0, 0, 640, 480)
        else clearInterval(interval)
      }, 60)
      return stream
    }
  })
  await p.goto('http://127.0.0.1:5173/?skip')
  await p.locator('nav').waitFor()
  await p.keyboard.press('g')
  await p.getByText('Enable camera', { exact: true }).waitFor()
  await delay(410)
  await sharp(await p.screenshot())
    .resize(1100)
    .toFile('.local/gesture-guide.jpg')
  await p.getByText('Enable camera', { exact: true }).click()
  await waitHint('Show open palm')
  await p.evaluate(() => {
    window.gestureLog = []
    const hint = document.querySelector('.gestureHint')
    const spy = new MutationObserver(() =>
      window.gestureLog.push([Math.round(performance.now()), hint.innerText]),
    )
    spy.observe(hint, { childList: true })
    window.addEventListener('click', (e) => window.gestureLog.push(['click', e.target.id]), true)
  })
  const { x, y } = await p.locator('#pin2').evaluate((e) => {
    const r = e.getBoundingClientRect()
    return {
      x: 0.5 - (r.x + r.width / 2 - innerWidth / 2) / innerWidth / 1.5,
      y: 0.5 + (r.y + r.height / 2 - innerHeight / 2) / innerHeight / 1.5,
    }
  })
  await pose('palm', x, y)
  await waitHint('Shanghai')
  await pose('victory', x + 0.12, y + 0.05)
  await waitHint('V · Hold')
  await p.locator('.cityHead h2').filter({ hasText: 'Shanghai' }).waitFor()
  assert.equal(await p.locator('.cityHead h2').count(), 1)
  console.log('Palm aim + V selected Shanghai with deliberately shifted fingers')
  for (const pause of [true, false]) {
    await pose('palm')
    await waitHint('Palm · V')
    await delay(530)
    await pose('thumb')
    await p.waitForFunction(
      (state) => document.querySelector('main').classList.contains('paused') === state,
      pause,
    )
    await delay(850)
    assert.equal(await p.locator('main.paused').count(), Number(pause))
  }
  console.log('Thumb up paused and resumed without repeats')
  for (const name of ['index', 'pinch', 'fist']) {
    await pose('palm', 0.5, 0.5)
    await waitHint('Palm · V')
    await pose(name)
    await delay(960)
    assert.equal(await p.locator('main.paused').count(), 0)
    assert.equal(await p.locator('.cityHead h2').innerText(), 'Shanghai')
  }
  await p.locator('.gestureHint').click()
  assert.equal(await p.evaluate(() => window.gestureTrack.readyState), 'ended')
  assert.equal(await p.locator('.pointer,[data-hand-target]').count(), 0)
  assert.deepEqual(errors, [])
  console.log('Old gestures ignored; closed synthetic stream')
} catch (error) {
  console.log(await p.evaluate(() => window.gestureLog?.slice(0, 36)))
  console.log(errors)
  await sharp(await p.screenshot())
    .resize(950)
    .toFile('.local/gesture-failure.jpg')
  throw error
} finally {
  await b.close()
}
