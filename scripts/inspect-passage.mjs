import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { progressFromPosition } from '../src/experience/transition.ts'

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 680 } })
  page.on('pageerror', (e) => console.error(e))
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  await mkdir('docs/captures/v11', { recursive: true })
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:3193') + '/?still&measure')
  await page.waitForSelector('[data-state=ready]')
  for (const position of [0.78, 0.89, 1, 1.25, 1.5, 1.75, 2]) {
    await page.evaluate(
      (p) => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * p),
      progressFromPosition(position),
    )
    await page.waitForFunction(
      (p) => Math.abs(Number(document.querySelector('canvas')?.dataset.offset) - p) < 0.004,
      position,
    )
    await page.screenshot({ path: 'docs/captures/v11/passage-' + position + '.jpg', quality: 92 })
  }
} finally {
  await browser.close()
}
