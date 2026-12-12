import { cp, mkdir } from 'node:fs/promises'
await mkdir('.local', { recursive: true })
await cp('node_modules/@mediapipe/tasks-vision/wasm', 'public/wasm', { recursive: true })
