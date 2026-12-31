import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { progressFromPosition, cinemaSpan } from '../src/experience/transition.ts'

const executablePath =
  process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({
  executablePath,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const folder = 'docs/captures/v8'
await mkdir(folder, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:3194') + '/?still&measure')
  await page.waitForSelector('[data-state=ready]')
  for (const [name, t] of [
    ['horizon', 0],
    ['approach', 0.32],
    ['descent', 0.55],
    ['depth', 0.74],
    ['arrival', 0.86],
  ]) {
    const offset = cinemaSpan * t
    const progress = progressFromPosition(offset)
    await page.evaluate(
      (p) => window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * p)),
      progress,
    )
    await page.waitForFunction(
      (o) => Math.abs(Number(document.querySelector('canvas')?.dataset.offset) - o) < 0.003,
      offset,
    )
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    await page.screenshot({ path: folder + '/city-' + name + '.jpg', quality: 92 })
    console.log(name)
  }
  if (errors.length) throw new Error(errors.join('\n'))
} finally {
  await browser.close()
}
