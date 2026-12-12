import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import { once } from 'node:events'
const dev = spawn(process.execPath, ['scripts/dev.mjs'], {
  env: { ...process.env, AURORA_PORT: '5174', AURORA_API_PORT: '8767', OPENAI_API_KEY: '' },
  stdio: 'inherit',
})
const base = 'http://127.0.0.1:5174'
try {
  for (let i = 0; i < 80; i++) {
    await new Promise((res) => setTimeout(res, 130))
    if (
      await fetch(base)
        .then((r) => r.ok)
        .catch(() => false)
    )
      break
  }
  await new Promise((res) => setTimeout(res, 1150))
  assert.match(await (await fetch(base)).text(), /AURORA/)
  assert.deepEqual(await (await fetch(base + '/api/health')).json(), { ok: true, assistant: false })
  console.log('Unified startup and local proxy OK')
} finally {
  dev.kill('SIGTERM')
  await once(dev, 'exit')
}
