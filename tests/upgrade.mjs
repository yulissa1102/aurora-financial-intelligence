import { chromium } from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const dir = '.local/' + (process.argv[2] || 'linked')
await mkdir(dir, { recursive: true })
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
p.setDefaultTimeout(8000)
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 500))
})
const key = (k) => p.keyboard.press(k)
const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
const shot = async (name, delay = 800) => {
  await p.waitForTimeout(delay)
  const file = '.local/' + name + '.png'
  await p.screenshot({ path: file })
  await sharp(file)
    .resize({ width: 1152, withoutEnlargement: true })
    .toFile(dir + '/' + name + '.jpg')
  console.log(name)
}
try {
  await p.goto('http://127.0.0.1:5173/?skip')
  await p.waitForSelector('nav')
  await p.getByTitle('Pause ticker').click()
  assert.equal(
    await p.locator('.tapeTrack').evaluate((e) => getComputedStyle(e).animationPlayState),
    'paused',
  )
  await p.getByTitle('Resume ticker').click()
  await p.locator('#pin2').hover({ force: true })
  await shot('hover', 400)
  await p.locator('#pin2').evaluate((el) => el.click())
  await p.getByRole('combobox').first().selectOption('5')
  assert.match(await p.locator('.cityPanel').innerText(), /38 USD bn/)
  await shot('bilateral', 1300)
  await key('4')
  await p.locator('.newsEntry button').last().click()
  await key('Space')
  assert.equal(await p.getByLabel('Replay day').inputValue(), '22')
  await shot('milestones')
  await key('5')
  await click('Run Simulation')
  await click('Regions')
  assert.equal(await p.locator('.region').count(), 14)
  await p.locator('.region button').filter({ hasText: 'China' }).click()
  await p.locator('.region summary').first().click()
  await shot('regions', 1800)
  await key('7')
  await shot('orbits', 2300)
  await click('Save & compare ↓')
  await click('Save')
  await p.getByLabel('US Equities', { exact: true }).fill('40')
  await p.locator('.mix summary').click()
  await p.locator('.comparisonTable').scrollIntoViewIfNeeded()
  await shot('saved-mix')
  const row = p.locator('.comparisonTable tr').filter({ hasText: 'US' })
  assert.match(await row.innerText(), /40%\s+22%/)
  await click('Load mix')
  assert.equal(await p.getByLabel('US Equities', { exact: true }).inputValue(), '22')
  await click('Delete')
  assert.equal(await p.locator('.mix').count(), 0)
  await key('1')
  await p.setViewportSize({ width: 1024, height: 768 })
  await shot('tablet-wide', 1300)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
