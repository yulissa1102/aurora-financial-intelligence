import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.setDefaultTimeout(13000)
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e)
})
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) console.log(m.text().slice(0, 480))
})
const pDenied = async () => {
  await page.getByText('Camera or local hand model unavailable').waitFor()
  assert.equal(await page.locator('.gestureHint').count(), 0)
}
const wait = (ms) => page.waitForTimeout(ms)
const key = (k) => page.keyboard.press(k)
const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
const shot = async (name, ms = 1200) => {
  await wait(ms)
  await page.screenshot({ path: '.local/' + name + '.png' })
  await sharp('.local/' + name + '.png')
    .resize({ width: 1100, withoutEnlargement: true })
    .toFile('.local/' + name + '.jpg')
  console.log(name)
}
try {
  await page.goto('http://127.0.0.1:5173/?skip')
  await page.waitForSelector('nav')
  await shot('overview')
  console.log(
    'FPS',
    await page.evaluate(async () => {
      let t = performance.now()
      for (let i = 0; i < 30; i++) await new Promise(requestAnimationFrame)
      return 30000 / (performance.now() - t)
    }),
  )
  await key('f')
  await wait(700)
  console.log('fullscreen', await page.evaluate(() => !!document.fullscreenElement))
  if (await page.evaluate(() => !!document.fullscreenElement)) await key('f')
  await click('AI Copilot')
  await page.locator('.prompt').first().click()
  await shot('copilot')
  await key('Escape')
  await key('7')
  await shot('galaxy', 2300)
  await page.getByLabel('US Equities', { exact: true }).fill('40')
  await page.getByText('Run Monte Carlo', { exact: true }).click()
  await wait(500)
  await key('5')
  await click('Run Simulation')
  await shot('scenario', 810)
  await key('6')
  await shot('climate')
  await key('1')
  await key('c')
  await page.locator('input[aria-label="Film"]').fill('22')
  await shot('cinema-wide')
  await page.locator('input[aria-label="Film"]').fill('49')
  await shot('cinema-galaxy')
  const dl = page.waitForEvent('download')
  await click('4K PNG')
  const file = await dl
  await file.saveAs('.local/galaxy-4k.png')
  const meta = await sharp(await file.path()).metadata()
  console.log('PNG', meta.width, meta.height)
  assert.equal(meta.width, 3840)
  await click('Record scene')
  await wait(1200)
  const video = page.waitForEvent('download')
  await click('Stop recording')
  console.log('video', (await video).suggestedFilename())
  await page.locator('input[aria-label="Film"]').fill('57')
  await shot('signature')
  await key('Escape')
  await key('g')
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('Test denial', 'NotAllowedError')
    }
  })
  await click('Enable camera')
  await pDenied()
  console.log(
    'camera',
    await page
      .locator('body')
      .innerText()
      .then((t) => t.slice(-190)),
  )
  if (await page.locator('.gestureHint').count()) await page.locator('.gestureHint').click()
  console.log('errors', errors)
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
