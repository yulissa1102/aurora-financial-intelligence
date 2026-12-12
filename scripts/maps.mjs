import sharp from 'sharp'
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'
const out = 'public/maps/'
const topo = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json'))
const countries = feature(topo, topo.objects.countries).features
let svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="2048"><rect width="100%" height="100%" fill="black"/>'
const catalog = ['Ocean']
countries.forEach(({ geometry, properties }, i) => {
  const paths = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  catalog.push(properties.name)
  for (const path of paths) {
    for (const ring of path) {
      if (
        properties.name !== 'Antarctica' &&
        ring.some((pt, i) => i && Math.abs(pt[0] - ring[i - 1][0]) > 180)
      ) {
        for (const pt of ring) if (pt[0] < 0) pt[0] += 360
      }
    }
    const d = path
      .map(
        (ring) =>
          'M' +
          ring
            .map(([x, y]) =>
              [(((x + 180) * 4096) / 360).toFixed(2), (((90 - y) * 2048) / 180).toFixed(2)].join(','),
            )
            .join(' ') +
          'Z',
      )
      .join('')
    svg += '<path fill-rule="evenodd" fill="rgb(' + (i + 1) + ',255,0)" d="' + d + '"/>'
  }
})
const raw = await sharp(Buffer.from(svg + '</svg>'))
  .removeAlpha()
  .raw()
  .toBuffer()
for (let i = 0; i < raw.length; i += 3) {
  const v = raw[i]
  if (v !== raw[i + 3] || v !== raw[i - 3] || v !== raw[i + 4096 * 3] || v !== raw[i - 4096 * 3])
    raw[i + 2] = 255
}
await sharp(raw, { raw: { width: 4096, height: 2048, channels: 3 } })
  .png()
  .toFile(out + 'areas.png')
writeFileSync('src/data/areas.json', JSON.stringify(catalog))
console.log(catalog.length)
if (process.argv.includes('--areas')) process.exit()
for (const [name, w] of [
  ['day', 4096],
  ['night', 8192],
  ['small', 4096],
]) {
  const src = sharp('.local/' + (name === 'day' ? 'day' : 'night') + '.jpg').resize(w)
  if (name !== 'day') src.sharpen({ sigma: 0.8, m1: 1.2, m2: 2.2 })
  await src.jpeg({ quality: 94, chromaSubsampling: '4:4:4' }).toFile(out + name + '.jpg')
}
// Tileable domain-warped fractal field for a drifting veil of cirrus
const hash = (x, y) => {
  let v = Math.imul(x, 1495) ^ Math.imul(y, 37829)
  v = Math.imul(v ^ (v >>> 16), 0x45d9f3b)
  return (Math.imul(v ^ (v >>> 16), 0x45d9f3b) >>> 0) / 2 ** 32
}
const mix = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t)
function noise(x, y, n) {
  x *= n
  y *= n
  const i = Math.floor(x),
    j = Math.floor(y),
    u = (i + n) % n,
    v = (i + 1 + n) % n
  return mix(mix(hash(u, j), hash(v, j), x - i), mix(hash(u, j + 1), hash(v, j + 1), x - i), y - j)
}
function fbm(x, y, n = 16, k = 7) {
  let s = 0,
    h = 0.5
  for (let i = 0; i < k; i++, n *= 2, h *= 0.59) s += noise(x, y, n) * h
  return s
}
const w = 2048,
  cloud = Buffer.alloc((w * w) / 2)
for (let i = 0; i < cloud.length; i++) {
  let x = (i % w) / w,
    y = Math.floor(i / w) / w
  const m = fbm(x, y, 12, 4),
    q = fbm(x + 0.4, y, 16, 5)
  const v = fbm(x + m * 0.065, y + q * 0.043, 32)
  cloud[i] = Math.min(255, Math.max(0, v * 0.78 + m * 0.22 - 0.52) ** 1.7 * 1120)
}
await sharp(cloud, { raw: { width: w, height: w / 2, channels: 1 } })
  .jpeg({ quality: 89 })
  .toFile(out + 'veil.jpg')
