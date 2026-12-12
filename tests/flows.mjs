import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
p.setDefaultTimeout(12000)
const problems = []
p.on('pageerror', (e) => problems.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') problems.push(m.text().slice(0, 300))
})
const wait = (n) => p.waitForTimeout(n)
const key = (k) => p.keyboard.press(k)
const click = (s) => p.getByRole('button', { name: s, exact: true }).first().click()
const shot = async (s) => {
  await wait(900)
  await sharp(await p.screenshot())
    .resize({ width: 1050, withoutEnlargement: true })
    .toFile('.local/' + s + '.jpg')
  console.log(s)
}
try {
  await p.goto('http://127.0.0.1:5173/?skip')
  await p.waitForSelector('nav')
  await shot('laptop')
  await click('Demo Mode')
  await click('Real data mode')
  await p.waitForFunction(() => !document.body.innerText.includes('Fetching'))
  console.log((await p.locator('.modal').innerText()).slice(0, 430))
  await key('Escape')
  await key('3')
  await p.getByLabel('Asset', { exact: true }).selectOption('10')
  await shot('ecb')
  for (const d of ['CSV', 'PNG']) {
    const saved = p.waitForEvent('download')
    await click(d)
    console.log((await saved).suggestedFilename())
  }
  await key('1')
  await click('AI Copilot')
  for (const q of [
    'Compare China, Australia and the United States',
    'What happens if interest rates rise by 100 basis points?',
    'Show me the 2020 financial market crash',
    'Visualise my portfolio risk',
    '对比澳大利亚和中国的气候风险',
    '定位上海',
    'Set Gold to 23%',
  ]) {
    const input = p.getByLabel('Ask Copilot')
    await input.fill(q)
    await input.press('Enter')
    await wait(650)
    console.log('answer', await p.locator('.chat p.assistant').last().innerText())
  }
  await key('Escape')
  await key('1')
  await key('h')
  await key('h')
  await key('r')
  for (const k of ['t', 't', 't', 'm', 'm', 'Space', 'Space']) await key(k)
  await key('?')
  await p.getByRole('dialog').waitFor()
  await key('Escape')
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('small')
  await click('Toggle left panel')
  await shot('left')
  await click('Toggle left panel')
  await key('5')
  await click('Toggle left panel')
  await shot('smallLab')
  await key('c')
  await p.getByLabel('Film', { exact: true }).fill('11')
  await shot('vertical')
  await p.getByLabel('Film', { exact: true }).fill('57')
  await shot('verticalEnd')
  await key('Escape')
  await p.setViewportSize({ width: 1920, height: 1080 })
  await key('1')
  await shot('desktop')
  await p.setViewportSize({ width: 1024, height: 768 })
  await shot('tablet')
  console.log(problems)
  assert.equal(problems.length, 0)
} finally {
  await browser.close()
}
