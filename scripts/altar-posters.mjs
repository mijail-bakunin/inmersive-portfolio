// Capture the procedural altar for the non-WebGL experience.
import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { room } from '../src/experience/transition.ts'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  for (const [width, height, name] of [
    [1680, 1000, 'wide'], [660, 1320, 'tall'],
    [1680, 1000, 'light-wide'], [660, 1320, 'light-tall'],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
    page.on('pageerror', e => console.error(e))
    page.on('console', m => { if (m.type() === 'error') console.error(m.text()) })
    await page.goto((process.env.APP_URL || 'http://127.0.0.1:3193') + '/?scene=2' + (name.startsWith('light-') ? '&light' : ''))
    await page.waitForSelector('[data-state=ready][data-scene="2"]')
    if (name.startsWith('light-')) await page.getByRole('button', { name: 'Use light theme' }).click()
    await page.locator('.rail button').nth(room.labyrinth).click()
    await page.waitForSelector('[data-exploring=true][data-lab-near=true]')
    const uri = await page.evaluate(() => new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(() =>
        resolve(document.querySelector('canvas').toDataURL('image/webp', .91))))))
    if (uri.length < 10000) throw new Error('Empty altar frame')
    await writeFile('public/stills/' + name + '-altar.webp', Buffer.from(uri.split(',')[1], 'base64'))
    console.log(name + '-altar', uri.length)
    await page.close()
  }
} finally { await browser.close() }
