import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
p.setDefaultTimeout(12000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
const send = async (text) => {
  const input = p.getByLabel('Ask Copilot')
  const count = await p.locator('.chat p.assistant').count()
  await input.fill(text)
  await input.press('Enter')
  if (!text.includes('电影')) {
    const line = p.locator('.chat p.assistant').nth(count)
    await line.waitFor()
    const answer = await line.innerText()
    console.log(text, answer)
    return answer
  }
}
try {
  await p.goto('http://127.0.0.1:5173/?skip')
  await p.locator('nav').waitFor()
  await p.getByRole('button', { name: 'AI Copilot' }).click()
  assert.match(await send('定位上海'), /-93/)
  assert.match(await send('Focus Australia'), /Australia/)
  assert.match(await send('Compare China, Australia and the United States'), /United States/)
  assert.match(await send('显示碳排放'), /Carbon emissions/)
  assert.match(await send('Black Emerald'), /Black Emerald/)
  assert.equal(await p.locator('main').getAttribute('data-theme'), '2')
  assert.match(await send('Open Markets'), /Markets/)
  assert.match(await send('Simulate oil +20%'), /Oil 20/)
  assert.match(await send('中国GDP下调0.8个百分点'), /-0.8/)
  assert.match(await send('加息 400 基点'), /指定支持/)
  assert.match(await send('2020 crash'), /2020/)
  assert.match(await send('黄金调到23%'), /23%/)
  const dl = p.waitForEvent('download')
  await send('生成报告')
  const report = JSON.parse(await readFile(await (await dl).path(), 'utf8'))
  assert.equal(report.simulated.portfolio.weights[7], 23)
  assert.equal(
    report.simulated.portfolio.weights.reduce((a, b) => a + b),
    100,
  )
  await send('电影模式')
  await p.locator('.transport').waitFor()
  assert.deepEqual(errors, [])
  console.log('All eleven UI command types passed')
} finally {
  await b.close()
}
