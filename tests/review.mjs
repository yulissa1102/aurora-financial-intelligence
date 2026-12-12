import { chromium } from 'playwright'
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
const round = process.argv[2] || 'baseline'
const folder = '.local/' + round
await mkdir(folder, { recursive: true })
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
const problems = []
p.on('pageerror', (e) => problems.push(e.message))
p.on('console', (m) => {
  if (m.type() === 'error') problems.push(m.text().slice(0, 500))
})
const sleep = (t) => p.waitForTimeout(t)
async function shot(name, t = 1200) {
  await sleep(t)
  const file = folder + '/' + name + '.png'
  await p.screenshot({ path: file })
  await sharp(file)
    .resize({ width: 1152, withoutEnlargement: true })
    .toFile(folder + '/' + name + '.jpg')
  console.log(
    name,
    await p.evaluate(() =>
      [...document.querySelectorAll('aside,nav,.quote,.pair,.marketTape,header')]
        .filter((e) => e.clientWidth && e.scrollWidth - e.clientWidth > 3 && !e.matches('.marketTape'))
        .map((x) => x.className),
    ),
  )
}
try {
  await p.goto('http://127.0.0.1:5173/?skip')
  await p.locator('nav').waitFor()
  await shot('overview')
  console.log(
    'frame ms',
    await p.evaluate(async () => {
      let t = performance.now()
      for (let i = 0; i < 45; i++) await new Promise(requestAnimationFrame)
      return (performance.now() - t) / 45
    }),
  )
  await p.locator('#pin2').evaluate((el) => el.click())
  await shot('city')
  await p.getByRole('combobox').first().selectOption('5')
  await shot('peer')
  await p.keyboard.press('7')
  await shot('galaxy', 1900)
  await p.keyboard.press('1')
  await p.setViewportSize({ width: 1280, height: 760 })
  await shot('laptop', 1650)
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('mobile')
  if (problems.length) throw Error(problems.join('\n'))
} finally {
  await b.close()
}
