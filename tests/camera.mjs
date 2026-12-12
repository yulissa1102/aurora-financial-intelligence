import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const p = await b.newPage()
p.setDefaultTimeout(20000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
try {
  await p.addInitScript(() => {
    window.tracks = []
    // A canvas supplies test frames. Never request camera hardware in the test.
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas')
      canvas.width = 640
      canvas.height = 480
      const ctx = canvas.getContext('2d')
      const stream = canvas.captureStream(12)
      window.tracks.push(stream.getVideoTracks()[0])
      const interval = setInterval(() => {
        if (stream.active) ctx.fillRect(0, 0, 640, 480)
        else clearInterval(interval)
      }, 80)
      return stream
    }
  })
  await p.goto('http://127.0.0.1:5173/?skip')
  await p.waitForSelector('nav')
  for (let i = 0; i < 2; i++) {
    await p.keyboard.press('g')
    assert.equal(await p.evaluate(() => window.tracks.length), i)
    await p.getByText('Enable camera', { exact: true }).click()
    await p.locator('.gestureHint').filter({ hasText: 'Show open palm' }).waitFor()
    await p.locator('.gestureHint').click()
    assert.deepEqual(
      await p.evaluate(() => window.tracks.map((x) => x.readyState)),
      Array(i + 1).fill('ended'),
    )
    assert.equal(await p.locator('.pointer,.gestureHint').count(), 0)
  }
  assert.deepEqual(errors, [])
  console.log('Two local model cycles on synthetic video, all tracks ended.')
} finally {
  await b.close()
}
