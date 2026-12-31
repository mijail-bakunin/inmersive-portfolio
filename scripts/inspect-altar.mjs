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
  await mkdir('docs/captures/v12', { recursive: true })
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:3193') + '/?still&measure')
  await page.waitForSelector('[data-state=ready]')
  for (const p of [0.89, 1.35, 1.75, 1.83, 1.9, 1.97, 2]) {
    await page.evaluate(
      (v) => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * v),
      progressFromPosition(p),
    )
    await page.waitForFunction(
      (v) => Math.abs(Number(document.querySelector('canvas')?.dataset.offset) - v) < 0.004,
      p,
    )
    await page.screenshot({ path: 'docs/captures/v12/altar-' + p + '.jpg', quality: 92 })
  }
} finally {
  await browser.close()
}
