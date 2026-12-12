import { chromium } from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('.local', { recursive: true })
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const p = await b.newPage({ viewport: { width: 2560, height: 1440 } })
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
const wait = (t) => p.waitForTimeout(t)
const key = (k) => p.keyboard.press(k)
try {
  await p.goto('http://127.0.0.1:5173/?skip')
  await p.locator('nav').waitFor()
  for (const [width, height] of [
    [2560, 1440],
    [3840, 2160],
  ]) {
    await p.setViewportSize({ width, height })
    await wait(1400)
    const metrics = await p.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect()
      return [
        r('.left').right < innerWidth * 0.32,
        r('.right').left > innerWidth * 0.68,
        r('nav').bottom <= r('.marketTape').top,
        r('.left').bottom <= r('nav').top,
        document.querySelector('#space').getContext('webgl2').isContextLost(),
      ]
    })
    console.log(width, metrics)
    assert.deepEqual(metrics, [true, true, true, true, false])
    await sharp(await p.screenshot(width === 3840 ? { path: '.local/overview-4k.png' } : {}))
      .resize(1100)
      .toFile('.local/layout' + width + '.jpg')
  }
  await key('3')
  await p.locator('#market canvas').first().waitFor()
  await wait(950)
  assert.equal(await p.locator('.pin:visible').count(), 0)
  await sharp(await p.screenshot())
    .resize(1100)
    .toFile('.local/markets3840.jpg')
  await key('1')
  await p.setViewportSize({ width: 390, height: 844 })
  await wait(600)
  await key('c')
  const film = p.getByLabel('Film', { exact: true })
  await film.fill('12')
  await wait(1100)
  await key('Space')
  const download = p.waitForEvent('download')
  await p.getByTitle('4K PNG').click()
  const image = await download
  const meta = await sharp(await image.path()).metadata()
  console.log('Portrait export', meta.width, meta.height)
  assert.equal(meta.width, 2160)
  assert.equal(meta.height, 3840)
  await image.saveAs('.local/asia-portrait-4k.png')
  await sharp(await image.path())
    .resize(355)
    .toFile('.local/portrait-still.jpg')
  await film.fill('60')
  await wait(220)
  await key('m')
  await p.getByTitle('Record scene').click()
  await wait(1200)
  await key('Space')
  await wait(200)
  const start = await film.inputValue()
  await wait(510)
  assert.equal(start, await film.inputValue())
  await key('Space')
  await wait(500)
  assert.ok(Number(start) < Number(await film.inputValue()))
  const movie = p.waitForEvent('download')
  await p.getByTitle('Stop recording').click()
  await (await movie).saveAs('.local/record-pause.webm')
  await key('Escape')
  assert.deepEqual(errors, [])
  console.log('Restart at end, pause/resume, manual stop OK')
} finally {
  await b.close()
}
