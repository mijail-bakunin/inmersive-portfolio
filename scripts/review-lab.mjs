import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { progressFromPosition } from '../src/experience/transition.ts'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: process.env.PHONE ? { width: 390, height: 844 } : { width: 960, height: 600 },
  })
  page.setDefaultTimeout(75000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || /metadataBase|THREE\.Clock/.test(m.text())) errors.push(m.text())
  })
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:3194') + '/?still&measure')
  await page.waitForSelector('[data-state=ready]')
  await mkdir('docs/captures/v17', { recursive: true })
  const positions = process.env.LAB_REVIEW_POS
    ? process.env.LAB_REVIEW_POS.split(',').map(Number)
    : [0.91, 1, 1.3, 1.5, 1.71, 1.73, 1.765, 1.81, 1.83, 1.85, 1.88, 1.94, 2]
  for (const p of positions) {
    await page.evaluate(
      (v) => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * v),
      progressFromPosition(p),
    )
    await page.waitForFunction(
      (p) => Math.abs(Number(document.querySelector('canvas')?.dataset.offset) - p) < 0.003,
      p,
    )
    await page.screenshot({
      path: 'docs/captures/v17/' + (process.env.PHONE ? 'phone-' : 'lab-') + p.toFixed(3) + '.jpg',
      quality: 90,
    })
  }
  console.log('Browser errors', errors)
  if (errors.length) process.exitCode = 1
} finally {
  await browser.close()
}
