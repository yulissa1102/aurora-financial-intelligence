import { chromium } from 'playwright'
import sharp from 'sharp'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-webgl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
page.on('pageerror', console.error)
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 1600))
})
const delay = (ms) => page.waitForTimeout(ms)
async function shot(name, ms = 1400) {
  await delay(ms)
  const file = '.local/' + name + '.png'
  await page.screenshot({ path: file, timeout: 20000 })
  console.log(name)
  await sharp(file)
    .resize({ width: 1152, withoutEnlargement: true })
    .toFile('.local/' + name + '.jpg')
}
try {
  await page.goto('http://127.0.0.1:5173/' + (process.argv.includes('intro') ? '' : '?skip'))
  if (process.argv.includes('intro')) {
    await page.waitForSelector('.intro')
    await shot('opening', 5530)
  }
  await page.locator('nav').waitFor({ timeout: 22000 })
  await shot('overview', 2200)
  console.log(
    await page.evaluate(() => [
      document.querySelector('canvas').getContext('webgl2')?.getParameter(7937),
      document.querySelector('#pin2').getBoundingClientRect().toJSON(),
    ]),
  )
  if (process.argv.includes('all')) {
    page.setDefaultTimeout(15000)
    const key = (k) => page.keyboard.press(k)
    const click = async (s) => page.getByText(s, { exact: true }).first().click()
    await page.locator('#pin2').evaluate((el) => el.click())
    await shot('shanghai')
    await key('3')
    await click('Candles')
    await shot('markets')
    await click('Correlation')
    await shot('correlation', 500)
    await key('4')
    await page.getByLabel('Replay day').fill('13')
    await shot('history')
    await key('5')
    await click('Run Simulation')
    await shot('scenario', 900)
    await key('6')
    await shot('climate')
    await key('7')
    await shot('galaxy', 2200)
    await key('1')
    await key('f')
    await shot('fullscreen')
    console.log('fullscreen', await page.evaluate(() => !!document.fullscreenElement))
    await key('f')
    await page.setViewportSize({ width: 390, height: 844 })
    await shot('mobile')
    await key('c')
    await page.getByLabel('Film', { exact: true }).fill('11')
    await shot('cinema', 1000)
  }
} finally {
  await browser.close()
}
