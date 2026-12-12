import { spawn } from 'node:child_process'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const python = process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python'
const server = spawn(
  python,
  [
    '-m',
    'uvicorn',
    'backend.main:app',
    '--host',
    '127.0.0.1',
    '--port',
    '8766',
    '--log-level',
    'warning',
  ],
  { env: { ...process.env, AURORA_STATIC: '1', OPENAI_API_KEY: '' }, stdio: 'inherit' },
)
const origin = 'http://127.0.0.1:8766'
let browser
try {
  browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  for (let i = 0; i < 25; i++) {
    if (
      await fetch(origin + '/api/health')
        .then((r) => r.ok)
        .catch(() => false)
    )
      break
    await new Promise((res) => setTimeout(res, 200))
  }
  assert.equal((await (await fetch(origin + '/api/health')).json()).ok, true)
  for (const fallback of [false, true]) {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 250))
    })
    if (fallback)
      await p.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type === 'webgl2' ? null : original.call(this, type, ...args)
        }
      })
    await p.goto(origin)
    await p.waitForSelector('nav')
    assert.equal(await p.getByText(/WebGL 2 unavailable/).count(), Number(fallback))
    if (!fallback) {
      await p.locator('#pin2').waitFor()
      const box = await p.locator('#pin2').boundingBox()
      await p.mouse.click(box.x + 4, box.y + 4)
      await p.getByText('Financial centre', { exact: true }).waitFor()
      await p.getByRole('combobox').selectOption('5')
      await p.getByText('Net to Tokyo').waitFor()
    }
    await p.keyboard.press('3')
    await p.locator('#market canvas').first().waitFor()
    await p.keyboard.press('5')
    await p.getByText('Run Simulation', { exact: true }).click()
    await p.getByText(/VaR \/ CVaR/).waitFor()
    console.log(fallback ? 'WebGL fallback' : 'WebGL', errors)
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser?.close()
  server.kill()
}
