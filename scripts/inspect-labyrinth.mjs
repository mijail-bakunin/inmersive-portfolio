import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { labyrinthPlan } from '../src/experience/labyrinthLayout.ts'

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 680 }, reducedMotion: 'reduce' })
  page.on('console', m => { if (m.type() === 'error') console.error(m.text()) })
  page.on('pageerror', e => console.error(e))
  await mkdir('docs/captures/v10', { recursive: true })
  await page.goto((process.env.APP_URL || 'http://127.0.0.1:3193') + '/?scene=1&measure')
  await page.waitForSelector('[data-exploring=true][data-state=ready]')
  await page.waitForTimeout(1500)
  await page.screenshot({ path: 'docs/captures/v10/lab-entry.jpg' })
  const queue = [[6, 0, []]], seen = new Set()
  let route = []
  while (queue.length) {
    const [x, y, path] = queue.shift(), key = x + ',' + y
    if (seen.has(key) || labyrinthPlan[y]?.[x] !== '.') continue
    seen.add(key)
    if (x === 6 && y === 12) { route = path; break }
    queue.push([x + 1, y, [...path, 'Right']], [x - 1, y, [...path, 'Left']],
      [x, y + 1, [...path, 'Forward']], [x, y - 1, [...path, 'Backward']])
  }
  const step = async direction => {
    const key = { Forward: 'w', Backward: 's', Left: 'a', Right: 'd' }[direction]
    await page.evaluate(key => window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })), key)
  }
  for (let i = 0; i < 7; i++) await step('Forward')
  for (let i = 0; i < route.length; i++) {
    await step(route[i]); await step(route[i])
    if (i === Math.floor(route.length / 2)) {
      await page.waitForTimeout(900)
      await page.screenshot({ path: 'docs/captures/v10/lab-passage.jpg' })
    }
  }
  for (let i = 0; i < 4; i++) await step('Forward')
  await page.waitForTimeout(900)
  await page.screenshot({ path: 'docs/captures/v10/lab-altar.jpg' })
  console.log('Altar available:', await page.getByText(/Hold Space or press and hold the rim/).count())
  await page.keyboard.down('Space')
  await page.waitForTimeout(900)
  await page.screenshot({ path: 'docs/captures/v10/lab-hand.jpg' })
  await page.keyboard.up('Space')
} finally { await browser.close() }
