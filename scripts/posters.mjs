// Capture the project's own procedurally rendered frames. No remote media is read.
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { progressFromPosition, room, lastStop } from '../src/experience/transition.ts'
import { existsSync } from 'node:fs'
const executablePath =
  process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({
  executablePath,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
await mkdir('public/stills', { recursive: true })
const base = process.env.APP_URL || 'http://127.0.0.1:3000'
try {
  for (const [width, height, name] of [
    [1680, 1000, 'wide'],
    [660, 1320, 'tall'],
    [1680, 1000, 'light-wide'],
    [660, 1320, 'light-tall'],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (e) => console.error(e))
    await page.goto(base + '/?still' + (name.startsWith('light-') ? '&light' : ''))
    await page.waitForSelector('[data-theme="' + (name.startsWith('light-') ? 'light' : 'dark') + '"]')
    await page.waitForSelector('[data-state=ready]')
    for (let i = 0; i < lastStop + 1 + 3; i++) {
      if (process.env.CITY_ONLY && i !== 0) continue
      if (process.env.LAB_ONLY && i !== room.labyrinth) continue
      const scene = i <= lastStop ? i : room.gallery
      const file =
        i === 0
          ? name + '-city'
          : i === room.labyrinth
            ? name + '-lab'
            : i <= lastStop
              ? name + (i - 2)
              : name + '-art' + (i - lastStop - 1)
      await page.evaluate(
        (progress) =>
          window.scrollTo(
            0,
            Math.round((document.documentElement.scrollHeight - innerHeight) * progress),
          ),
        progressFromPosition(scene),
      )
      await page.waitForSelector('[data-scene="' + scene + '"]')
      if (i > lastStop)
        await page.evaluate(
          (index) => document.querySelectorAll('.projects button')[index].click(),
          i - lastStop - 1,
        )
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
          ),
      )
      const uri = await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() =>
              resolve(document.querySelector('canvas').toDataURL('image/webp', 0.91)),
            ),
          ),
      )
      console.log(file, uri.length)
      if (uri.length < 10000) throw new Error('The frame was empty')
      await writeFile('public/stills/' + file + '.webp', Buffer.from(uri.split(',')[1], 'base64'))
    }
    await page.close()
  }
} finally {
  await browser.close()
}
