import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
const url =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
const path = 'public/hand_landmarker.task'
const checksum = 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'
const valid = (data) => createHash('sha256').update(data).digest('hex') === checksum
try {
  const existing = await readFile(path)
  if (!valid(existing))
    throw new Error('Unexpected existing hand model. Move it aside before trying again.')
  console.log('Hand model already verified.')
} catch (err) {
  if (err.code !== 'ENOENT') throw err
  const response = await fetch(url, { signal: AbortSignal.timeout(90000) })
  if (!response.ok) throw new Error('Hand model download failed, HTTP ' + response.status)
  const model = Buffer.from(await response.arrayBuffer())
  if (!valid(model)) throw new Error('Hand model checksum mismatch. No file installed.')
  await writeFile(path, model, { flag: 'wx' })
  console.log('Google MediaPipe hand model verified and saved locally. Camera remains off.')
}
