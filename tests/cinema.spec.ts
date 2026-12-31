import { test, expect, type Page } from '@playwright/test'
import { progressFromPosition, room } from '../src/experience/transition'
import AxeBuilder from '@axe-core/playwright'
import { visitScene } from './visitScene'
const canvas = (page: Page) => page.locator('canvas')
async function rendered(page: Page) {
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ready', { timeout: 45_000 })
  await expect(canvas(page)).toHaveCount(1)
}
async function seek(page: Page, position: number) {
  await page.evaluate(
    (p) => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * p),
    progressFromPosition(position),
  )
  await expect
    .poll(async () => Math.abs(Number(await canvas(page).getAttribute('data-offset')) - position))
    .toBeLessThan(0.003)
}
const failures = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const errors: string[] = []
  failures.set(page, errors)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  })
})
test.afterEach(({ page }) => {
  expect(failures.get(page)).toEqual([])
})

test('all reversible seams draw distinct, exposed frames with a single render surface', async ({
  page,
}, info) => {
  test.setTimeout(150000)
  await page.setViewportSize({ width: 704, height: 440 })
  await page.goto('/?still&measure')
  await rendered(page)
  const scenes: number[][] = []
  for (let i = 0; i <= 12; i++) {
    await seek(page, i / 2)
    if (i > 3 && i % 2)
      await expect
        .poll(async () => Number(await canvas(page).getAttribute('data-blend')))
        .toBeCloseTo(0.5, 1)
    const frame = await page.screenshot({ path: info.outputPath('frame-' + i + '.jpg'), quality: 92 })
    const image = await page.evaluate(async (encoded) => {
      const r = await fetch('data:image/jpeg;base64,' + encoded)
      const bitmap = await createImageBitmap(await r.blob())
      const context = new OffscreenCanvas(64, 40).getContext('2d')!
      context.drawImage(bitmap, 0, 0, 64, 40)
      const data = context.getImageData(0, 0, 64, 40).data
      const gray: number[] = []
      let chroma = 0
      for (let j = 0; j < data.length; j += 4) {
        gray.push(data[j + 1])
        chroma += Math.abs(data[j] - data[j + 2])
      }
      return { gray, chroma: chroma / gray.length }
    }, frame.toString('base64'))
    expect(Math.max(...image.gray) - Math.min(...image.gray)).toBeGreaterThan(80)
    if (i > 2) expect(image.chroma).toBeLessThan(15)
    const last = scenes.at(-1)
    if (last)
      expect(
        image.gray.reduce((sum, x, k) => sum + Math.abs(x - last[k]), 0) / last.length,
      ).toBeGreaterThan(7)
    scenes.push(image.gray)
  }
  for (const p of [5.5, 4.5, 3.5, 2.5, 1.5, 1, 0.5, 0]) await seek(page, p)
  await expect(canvas(page)).toHaveCount(1)
})

test('a short wheel gesture stays within the entrance shot and the camera settles', async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 460 })
  await page.goto('/?measure')
  await rendered(page)
  await page.keyboard.press('PageDown')
  await expect(page.locator('main')).toHaveAttribute('data-scene', '1')
  await page.keyboard.press('PageDown')
  const c = canvas(page)
  await expect(c).toHaveAttribute('data-offset', '2.0000')
  await expect(c).toHaveAttribute('data-take', '0.000')
  const resting = await c.getAttribute('data-pose')
  await page.mouse.move(350, 230)
  await page.mouse.wheel(0, 80)
  await expect.poll(async () => Number(await c.getAttribute('data-offset'))).toBeGreaterThan(2.12)
  await page.waitForTimeout(1300)
  const p = Number(await c.getAttribute('data-offset'))
  expect(p).toBeGreaterThan(2.12)
  expect(p).toBeLessThan(2.26)
  await expect(c).toHaveAttribute('data-blend', '0.000')
  expect(await c.getAttribute('data-pose')).not.toEqual(resting)
  await page.mouse.wheel(0, -160)
  await expect.poll(async () => Number(await c.getAttribute('data-offset'))).toBeLessThan(2)
  await expect.poll(async () => Number(await c.getAttribute('data-offset'))).toBeGreaterThan(1.7)
})

test('opening plays, scrubs in both directions and zooms', async ({ page }, info) => {
  test.setTimeout(240_000)
  await page.setViewportSize({ width: 800, height: 500 })
  await page.goto('/?measure')
  await rendered(page)
  const c = canvas(page)
  await expect(page.locator('.cinema-controls')).toHaveCount(0)
  await expect.poll(async () => Number(await c.getAttribute('data-offset'))).toBeGreaterThan(0)
  await page.keyboard.press('ArrowLeft')
  for (const position of [187, 375, 460, 531, 719, 875, 1000, 460, 0]) {
    await seek(page, (position / 1000) * 0.78)
    await expect
      .poll(async () => Number(await c.getAttribute('data-offset')))
      .toBeCloseTo((position / 1000) * 0.78, 2)
    if ([0, 375, 531, 875].includes(position))
      await page.screenshot({ path: info.outputPath('intro-' + position + '.jpg'), quality: 92 })
  }
  await page.evaluate(() => (document.activeElement as HTMLElement)?.blur())
  await page.mouse.move(400, 250)
  await page.keyboard.down('Shift')
  await page.mouse.wheel(0, -100)
  await page.keyboard.up('Shift')
  await expect.poll(async () => Number(await c.getAttribute('data-zoom'))).toBeGreaterThan(1)
  await page.keyboard.press('-')
  await expect.poll(async () => Number(await c.getAttribute('data-zoom'))).toBeLessThan(1.1)
  await page.keyboard.press('ArrowRight')
  await expect.poll(async () => Number(await c.getAttribute('data-offset'))).toBeGreaterThan(0)
  const forward = Number(await c.getAttribute('data-offset'))
  await page.keyboard.press('ArrowLeft')
  await expect.poll(async () => Number(await c.getAttribute('data-offset'))).toBeLessThan(forward)
  await page.keyboard.press('PageDown')
  await expect(page.locator('main')).toHaveAttribute('data-scene', '1')
})

test('the city plays through and enters the passage without a button press', async ({ page }) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 700, height: 460 })
  await page.goto('/?measure')
  await rendered(page)
  await expect(page.locator('.copy button:visible, .scene-cta')).toHaveCount(0)
  await expect
    .poll(async () => Number(await canvas(page).getAttribute('data-offset')), {
      timeout: 45_000,
    })
    .toBeGreaterThan(0.5)
  await expect(page.locator('main')).toHaveAttribute('data-scene', '1', { timeout: 45_000 })
  await expect
    .poll(async () => Number(await canvas(page).getAttribute('data-offset')), { timeout: 15_000 })
    .toBeCloseTo(0.91, 2)
})

test('full bleed expansion, keyboard wrap, scroll lock, focus and precise return', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 840, height: 560 })
  await page.goto('/?measure')
  await rendered(page)
  await seek(page, room.gallery + 0.13)
  const list = page.locator('.projects button')
  const start = await page.evaluate(() => scrollY)
  await list.first().focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Project details' })
  await expect(dialog).toBeVisible()
  await expect(canvas(page)).toHaveAttribute('data-focus', '1.000')
  await expect(canvas(page)).toHaveAttribute('data-expanded', '0')
  expect(await dialog.boundingBox()).toMatchObject({ x: 0, y: 0, width: 840, height: 560 })
  await page.mouse.wheel(0, 810)
  await page.keyboard.press('ArrowLeft')
  await expect(dialog.locator('h2')).toHaveText('Interactive Experiences')
  await expect(canvas(page)).toHaveAttribute('data-expanded', '2')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(dialog.locator('h2')).toHaveText('Artificial Intelligence')
  await expect(canvas(page)).toHaveAttribute('data-expanded', '1')
  await page.waitForTimeout(1200)
  await page.screenshot({ path: info.outputPath('project.jpg') })
  expect(await page.evaluate(() => scrollY)).toBe(start)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(canvas(page)).toHaveAttribute('data-focus', '0.000')
  await expect(list.first()).toBeFocused()
  expect(await page.evaluate(() => scrollY)).toBe(start)
  await expect(canvas(page)).toHaveCount(1)
})

test('mobile details leave control space below every caption and support horizontal swipes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?static')
  await visitScene(page, room.gallery)
  await page.locator('.projects button').first().click()
  const touch = await page.context().newCDPSession(page)
  await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  const modal = page.locator('.details')
  for (const i of [0, 1, 2]) {
    await expect(modal.locator('.poster')).toHaveClass('poster art' + i)
    const story = (await modal.locator('.story').boundingBox())!
    const buttons = (await modal.locator('.pair').boundingBox())!
    expect(buttons.y).toBeGreaterThan(story.y + story.height)
    expect(buttons.y + buttons.height).toBeLessThanOrEqual(844)
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: 320, y: 174 }],
    })
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: 106, y: 174 }],
    })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  await expect(modal.locator('h2')).toHaveText('Digital Systems')
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(axe.violations.map((v) => v.id)).toEqual([])
})

test('system reduced motion disables travel and cuts directly to full artwork', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 440 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?measure')
  await rendered(page)
  await seek(page, room.gallery - 0.52)
  await expect(canvas(page)).toHaveAttribute('data-take', '0.000')
  await expect(canvas(page)).toHaveAttribute('data-blend', '0.000')
  await expect(page.locator('article')).toHaveCSS('opacity', '1')
  await page.keyboard.press('PageDown')
  await page.locator('.projects button').last().click()
  await expect(canvas(page)).toHaveAttribute('data-focus', '1.000')
  await page.keyboard.press('Escape')
  await expect(canvas(page)).toHaveAttribute('data-focus', '0.000')
})

test('losing the graphics context preserves the open work and keyboard navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 720, height: 462 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?measure')
  await rendered(page)
  await visitScene(page, room.gallery)
  await page.locator('.projects button').first().click()
  await expect(canvas(page)).toHaveAttribute('data-focus', '1.000')
  await canvas(page).evaluate((c: HTMLCanvasElement) => {
    const ext = c.getContext('webgl2')?.getExtension('WEBGL_lose_context')
    if (!ext) throw new Error('Context loss extension missing')
    ext.loseContext()
  })
  await expect(page.locator('main')).toHaveAttribute('data-state', 'static')
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('dialog.details .poster')).toHaveClass('poster art0')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('dialog.details .poster')).toHaveClass('poster art1')
  await page.keyboard.press('Escape')
  await page.keyboard.press('End')
  await expect(page.locator('main')).toHaveAttribute('data-scene', String(room.exit))
})
