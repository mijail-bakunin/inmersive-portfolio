import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
const ready = (p: Page) => expect(p.locator('main')).toHaveAttribute('data-state', 'ready')
const scene = (p: Page, i: number) => expect(p.locator('main')).toHaveAttribute('data-scene', String(i))
const rail = (p: Page, i: number) => p.locator('.rail button').nth(i)
const afterFrames = async (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  )
test('real WebGL and input on five stops', async ({ page }, info) => {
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
  await page.getByRole('slider').press('ArrowLeft')
  await expect(page.getByRole('slider')).toHaveValue('0.31')
  await audio.click()
  await page.getByText('Scroll to explore').click()
  await scene(page, 1)
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.querySelector('article')!).opacity))
    .toBe('1')
  const hold = page.getByText('Hold to disperse')
  await hold.hover()
  await page.mouse.down()
  await expect
    .poll(async () => Number(await page.locator('canvas').getAttribute('data-dispersion')))
    .toBeGreaterThan(0.86)
  await page.screenshot({ path: info.outputPath('dissolve.jpg') })
  await page.mouse.up()
  await expect
    .poll(async () => Number(await page.locator('canvas').getAttribute('data-dispersion')))
    .toBeLessThan(0.005)
  await page.screenshot({ path: info.outputPath('reform.jpg') })
  await page.keyboard.press('PageDown')
  await scene(page, 2)
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.querySelector('article')!).opacity))
    .toBe('1')
  await page.mouse.click(495, 304)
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
  await page.getByText('Menu', { exact: true }).click()
  await page.locator('dialog nav button').nth(3).click()
  await scene(page, 3)
  await page.keyboard.press('End')
  await scene(page, 4)
  await page.getByRole('button', { name: 'Start a project' }).click()
  await page.getByLabel('What would you like to build?').fill('Example')
  await expect(page.getByText('Copy brief')).toBeEnabled()
  await page.keyboard.press('Escape')
  await page.getByText('Back to top').click()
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
  for (const i of [1, 2, 3, 4, 0]) {
    await rail(p, i).tap()
    await scene(p, i)
    if (i === 2)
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
  await rail(page, 2).click()
  await scene(page, 2)
  await page.getByText('Artificial Intelligence').click()
  await expect(page.locator('dialog.details')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.keyboard.press('End')
  await scene(page, 4)
  await expect(page.locator('a[href*="REPLACE_"]')).toHaveCount(0)
})
test('contrast and accessibility rules on each stop', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?static')
  const issues: string[] = []
  for (let i = 0; i < 5; i++) {
    await rail(page, i).click()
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
  test.setTimeout(240000)
  for (let j = 0; j < 10; j++) {
    for (const i of [1, 2, 3, 4, 3, 2, 1, 0]) {
      await rail(page, i).click()
      await scene(page, i)
      await afterFrames(page)
    }
    values.push(await c.getAttribute('data-resources'))
  }
  console.log(values)
  expect(values[0]).toBeTruthy()
  expect(new Set(values).size).toBe(1)
})
