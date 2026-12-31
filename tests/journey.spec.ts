import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { visitScene } from './visitScene'
import { room, stops } from '../src/experience/transition'
const ready = (p: Page) => expect(p.locator('main')).toHaveAttribute('data-state', 'ready')
const scene = (p: Page, i: number) => expect(p.locator('main')).toHaveAttribute('data-scene', String(i))
const afterFrames = async (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  )
test('real WebGL and input on six stops', async ({ page }, info) => {
  // Keep the navigation test independent of the external exchange-rate service.
  await page.route('**/api/exchange-rate', (route) =>
    route.fulfill({ json: { rate: 1200, asOf: null } }),
  )
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('/?measure')
  await ready(page)
  const canvas = await page.locator('canvas').elementHandle()
  const audio = page.locator('.sound')
  await expect(audio).toHaveAttribute('aria-pressed', 'false')
  await audio.click()
  await expect(audio).toHaveAttribute('aria-pressed', 'true')
  await audio.click()
  await visitScene(page, room.human)
  await scene(page, room.human)
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.querySelector('article')!).opacity))
    .toBe('1')
  const hold = page.locator('.interact')
  await hold.hover()
  await page.mouse.down()
  await expect
    .poll(async () => Number(await page.locator('canvas').getAttribute('data-dispersion')), {
      timeout: 20_000,
    })
    .toBeGreaterThan(0.86)
  await page.screenshot({ path: info.outputPath('dissolve.jpg') })
  await page.mouse.up()
  await expect
    .poll(async () => Number(await page.locator('canvas').getAttribute('data-dispersion')))
    .toBeLessThan(0.005)
  await page.screenshot({ path: info.outputPath('reform.jpg') })
  await page.keyboard.press('PageDown')
  await scene(page, room.gallery)
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.querySelector('article')!).opacity))
    .toBe('1')
  await page.getByRole('button', { name: /Artificial Intelligence/ }).click()
  const modal = page.locator('dialog.details')
  await expect(modal).toBeVisible()
  await expect(modal.locator('h2')).toHaveText('Artificial Intelligence')
  await page.getByLabel('Next project').click()
  await expect(modal.locator('h2')).toHaveText('Interactive Experiences')
  await page.waitForTimeout(1600)
  await page.screenshot({ path: info.outputPath('detail.jpg') })
  await page.keyboard.press('Escape')
  await expect(modal).toBeHidden()
  await page.getByRole('button', { name: /Digital Systems/ }).click()
  await expect(modal).toBeVisible()
  await page.getByLabel('Previous project').click()
  await expect(modal.locator('h2')).toHaveText('Interactive Experiences')
  await page.keyboard.press('Escape')
  await visitScene(page, room.machine)
  await scene(page, room.machine)
  await page.keyboard.press('End')
  await scene(page, room.exit)
  await page.getByRole('button', { name: 'Start a project' }).click()
  await page.getByLabel('Name').fill('Example Studio')
  await page.getByLabel('Email address').fill('hello@example.org')
  await page.getByLabel('Project type').selectOption('Digital design')
  await page.getByLabel('Message').fill('We need an interactive launch page for our next project.')
  await page.getByRole('button', { name: 'Prepare email' }).click()
  await expect(page.getByRole('status').last()).toHaveText(
    'Your email app opened a draft. Send it to complete your message.',
  )
  await page.keyboard.press('Escape')
  await page.keyboard.press('Home')
  await scene(page, 0)
  await expect(page.locator('canvas')).toHaveCount(1)
  expect(await canvas?.evaluate((o) => o === document.querySelector('canvas'))).toBe(true)
  expect(errors).toEqual([])
})
test('touch, reduced motion and all gallery items', async ({ browser }) => {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  await p.goto('/')
  await ready(p)
  for (const i of [...stops.slice(1), 0]) {
    await visitScene(p, i)
    await scene(p, i)
    if (i === room.gallery)
      for (let j = 0; j < 3; j++) {
        await p.locator('.projects button').nth(j).tap()
        await expect(p.locator('dialog.details')).toBeVisible()
        await p.locator('dialog.details .close').tap()
      }
  }
  await p.close()
})
test('no WebGL still permits navigation and project details', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('main')).toHaveAttribute('data-state', 'static')
  await expect(page.locator('canvas')).toHaveCount(0)
  await visitScene(page, room.gallery)
  await scene(page, room.gallery)
  await page.getByText('Artificial Intelligence').click()
  await expect(page.locator('dialog.details')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.keyboard.press('End')
  await scene(page, room.exit)
  await expect(page.locator('a[href*="REPLACE_"]')).toHaveCount(0)
})
test('contrast and accessibility rules on each stop', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?static')
  const issues: string[] = []
  for (const i of stops) {
    await visitScene(page, i)
    await scene(page, i)
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    issues.push(...results.violations.map((v) => v.id + ': ' + v.nodes.map((n) => n.target)))
  }
  expect(issues).toEqual([])
})
test('10 return trips keep canvas and GPU resource counts stable', async ({ page }) => {
  await page.setViewportSize({ width: 620, height: 400 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?measure')
  await ready(page)
  const c = page.locator('canvas')
  const values = []
  test.setTimeout(600000)
  for (let j = 0; j < 10; j++) {
    for (const i of [...stops.slice(1), ...stops.slice(0, -1).reverse()]) {
      await visitScene(page, i)
      await scene(page, i)
      await afterFrames(page)
    }
    values.push(await c.getAttribute('data-resources'))
  }
  console.log(values)
  expect(values[0]).toBeTruthy()
  expect(new Set(values).size).toBe(1)
})
