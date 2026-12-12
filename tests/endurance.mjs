import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
const cdp = await page.context().newCDPSession(page)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 200))
})
const wait = (t) => page.waitForTimeout(t)
async function sample() {
  await wait(1000)
  await cdp.send('HeapProfiler.collectGarbage')
  await wait(300)
  await cdp.send('HeapProfiler.collectGarbage')
  const { usedSize } = await cdp.send('Runtime.getHeapUsage')
  const counters = await cdp.send('Memory.getDOMCounters')
  const record = {
    heapMiB: +(usedSize / 1048576).toFixed(2),
    workers: page.workers().length,
    canvases: await page.locator('canvas').count(),
    ...counters,
  }
  console.log(JSON.stringify(record))
  return record
}
async function cycle() {
  for (const key of ['2', '3', '4', '5', '6', '7', 'c', 'Escape', '1']) {
    await page.keyboard.press(key)
    await wait(220)
  }
  await page.locator('nav').waitFor()
}
try {
  await page.goto('http://127.0.0.1:5173/?skip')
  await page.locator('nav').waitFor()
  await cycle()
  await cycle()
  const start = await sample()
  for (let i = 0; i < 4; i++) await cycle()
  await sample()
  for (let i = 0; i < 4; i++) await cycle()
  const end = await sample()
  assert.equal(end.workers, 0)
  assert.equal(end.canvases, start.canvases)
  assert.ok(end.heapMiB < start.heapMiB + 10)
  assert.ok(end.nodes < start.nodes + 250)
  assert.ok(end.jsEventListeners < start.jsEventListeners + 50)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
