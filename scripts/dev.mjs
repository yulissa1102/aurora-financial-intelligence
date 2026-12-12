import { createServer } from 'vite'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
const win = process.platform === 'win32'
const python = win ? '.venv/Scripts/python.exe' : '.venv/bin/python'
function init() {
  if (!existsSync(python)) {
    const exe = ['python3.12', 'python3.13', 'python3', 'python'].find(
      (p) => spawnSync(p, ['-c', 'import sys; assert sys.version_info >= (3,10)']).status === 0,
    )
    if (!exe || spawnSync(exe, ['-m', 'venv', '.venv'], { stdio: 'inherit' }).status !== 0) return false
  }
  if (spawnSync(python, ['-c', 'import fastapi,uvicorn,httpx,dotenv'], { stdio: 'ignore' }).status !== 0)
    return (
      spawnSync(python, ['-m', 'pip', 'install', '-r', 'backend/requirements.txt'], {
        stdio: 'inherit',
      }).status === 0
    )
  return true
}
const ready = init()
const server = await createServer()
await server.listen()
server.printUrls()
const api = ready
  ? spawn(
      python,
      [
        '-m',
        'uvicorn',
        'backend.main:app',
        '--host',
        '127.0.0.1',
        '--port',
        process.env.AURORA_API_PORT || '8765',
      ],
      {
        stdio: 'inherit',
      },
    )
  : null
if (!api) console.warn('Python unavailable. Offline demo running.')
function shutdown() {
  api?.kill()
  server.close().then(() => process.exit())
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
process.on('exit', () => api?.kill())
if (process.argv.includes('--open')) server.openBrowser()
