import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'

const base = process.env.AURORA_URL || 'http://127.0.0.1:5173'
const capture = process.argv.includes('--screenshots')
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const p = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
const errors = [],
  maps = new Set()
p.setDefaultTimeout(18000)
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 250))
})
p.on('requestfailed', (r) => {
  if (r.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(r.url())
})
p.on('response', (r) => {
  if (!r.ok() && r.status() !== 304) errors.push(r.status() + ' ' + r.url())
  if (r.url().startsWith(base + '/maps/')) maps.add(r.url().split('/').pop())
  if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== base)
    errors.push('external request ' + r.url())
})
const pause = (ms) => p.waitForTimeout(ms)
const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
const go = async (key) => {
  await p.evaluate(() => document.activeElement?.blur())
  await p.keyboard.press(key)
  await pause(480)
}
const shot = async (name, ms = 900) => {
  await p.mouse.move(30, 30)
  await pause(ms)
  if (capture) await p.screenshot({ path: 'docs/images/' + name + '.png' })
}
const right = async () => (await p.locator('aside.right').innerText()).replace(/\s+/g, ' ')
const sample = async (bp, expected, save = false) => {
  for (const [index, name] of [
    'Fed funds',
    'Oil',
    'USD index',
    'China GDP',
    'Carbon',
    'Volatility',
  ].entries()) {
    const field = p.getByRole('slider', { name, exact: true })
    const val = String(index === 0 ? bp : 0)
    await field.fill(val)
    assert.equal(await field.inputValue(), val)
  }
  // The previous VaR row can still be visible just before React starts the new
  // worker. Wait for this run, then read a single completed result snapshot.
  await Promise.all([p.waitForEvent('worker'), click('Run Simulation')])
  const result = await p.waitForFunction((tailRisk) => {
    const panel = document.querySelector('aside.right')?.innerText.replace(/\s+/g, ' ')
    return panel?.includes('VaR / CVaR') && panel.includes(tailRisk) && !panel.includes('Running…')
      ? panel
      : null
  }, expected.at(-1))
  const out = await result.jsonValue()
  await result.dispose()
  if (save) await shot('scenario', 850)
  console.log('Lab', bp, out.slice(0, 340))
  for (const val of expected) assert.ok(out.includes(val), val + ' missing')
  assert.equal(await p.locator('.right select').last().inputValue(), '10000')
}
try {
  console.log(browser.version())
  assert.deepEqual(await (await p.request.get(base + '/api/health')).json(), {
    ok: true,
    assistant: false,
  })
  await p.goto(base + '/')
  await p.locator('nav').waitFor({ timeout: 45000 })
  await p.locator('#pin2').waitFor()
  await shot('overview', 1500)
  console.log('Maps', ...maps)
  for (const name of ['day.jpg', 'veil.jpg', 'areas.png']) assert.ok(maps.has(name))
  assert.ok(maps.has('night.jpg') || maps.has('small.jpg'))
  assert.ok(await p.locator('canvas#space').evaluate((e) => !!e.getContext('webgl2')))
  await go('2')
  await p.locator('#pin2').evaluate((el) => el.click())
  await p.getByRole('combobox').first().selectOption('5')
  const flows = await p.locator('.cityPanel').innerText()
  console.log('Flows', flows.replace(/\s+/g, ' ').slice(0, 420))
  assert.match(flows, /38 USD bn/)
  assert.match(flows.replace(/\s+/g, ' '), /Inflow 68 Outflow 161 Net -93/)
  await shot('flows', 1750)
  await go('3')
  await click('Candles')
  await p.locator('#market canvas').first().waitFor()
  const download = p.waitForEvent('download')
  await click('CSV')
  const csv = await readFile(await (await download).path(), 'utf8')
  console.log('CSV', csv.slice(-120))
  assert.match(csv, /5872\.16/)
  await go('4')
  await p.locator('.newsEntry button').last().click()
  await go('Space')
  console.log('Time', await p.locator('.timeline b').first().innerText(), await right())
  assert.equal(await p.getByLabel('Replay day').inputValue(), '22')
  assert.equal(await p.locator('.timeline b').first().innerText(), '2020-03-23')
  assert.match(await right(), /VIX 56.84 .*drawdown -20.92%/)
  await go('5')
  await sample(0, ['6.87%', '+$0', '9.87%', '9.3 / 12.6%'])
  await sample(100, ['6.87%', '3.11%', '−$3,759', '9.87%', '12.5 / 15.7%'], true)
  await go('7')
  assert.equal(await p.getByLabel('Cash', { exact: true }).inputValue(), '5')
  await click('AI Copilot')
  await p.getByText(/Local Demo Assistant/).waitFor()
  const change = p.getByLabel('Ask Copilot')
  await change.fill('Set Cash to 20%')
  await change.press('Enter')
  await p.locator('.chat p.assistant').filter({ hasText: 'Cash → 20%' }).waitFor()
  await p.getByTitle('Close copilot').click()
  await p.waitForFunction(() => document.querySelector('input[aria-label="Cash"]')?.value === '20')
  const mix = await p.locator('.left input[type=range]').evaluateAll((els) => els.map((e) => +e.value))
  console.log('Cash 20%', mix.join('/'))
  assert.deepEqual(mix, [18, 11, 8, 6, 12, 7, 5, 7, 20, 6])
  await shot('portfolio', 2400)
  await go('5')
  await sample(0, ['6.26%', '+$0', '8.32%', '7.4 / 10.3%'])
  await sample(100, ['6.26%', '3.19%', '−$3,071', '8.32%', '10.1 / 12.9%'])
  await go('6')
  await click('3°C')
  await click('Physical risk')
  for (const [country, score] of [
    ['Australia', '94.5'],
    ['China', '70.5'],
  ]) {
    await p.getByLabel('Country', { exact: true }).selectOption({ label: country })
    console.log(country, (await right()).slice(-250))
    assert.ok((await right()).includes(score))
  }
  await go('1')
  await click('AI Copilot')
  await p.getByText(/Local Demo Assistant/).waitFor()
  const ask = p.getByLabel('Ask Copilot')
  await ask.fill('Compare China, Australia and the United States')
  await ask.press('Enter')
  const reply = p.locator('.chat p.assistant').filter({ hasText: 'United States' }).last()
  await reply.waitFor()
  console.log('Local', await reply.innerText())
  assert.match(await reply.innerText(), /35.00% .*28.00% .*25.00%/)
  assert.deepEqual(errors, [])
  console.log('Release walkthrough passed')
} catch (e) {
  await mkdir('.local', { recursive: true })
  await p.screenshot({ path: '.local/release-error.png' })
  console.error(errors)
  throw e
} finally {
  await browser.close()
}
