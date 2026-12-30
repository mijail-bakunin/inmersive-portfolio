import { test, expect } from '@playwright/test'

test('numbered navigation crosses intermediate scenes and their transitions in both directions', async ({
  page,
}) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 800, height: 520 })
  await page.goto('/?measure&scene=2')
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ready', { timeout: 45_000 })
  await expect(page.locator('main')).toHaveAttribute('data-scene', '2')
  await page.evaluate(() => {
    const main = document.querySelector('main')!
    const canvas = document.querySelector('canvas')!
    const root = document.documentElement
    root.dataset.visits = main.dataset.scene
    new MutationObserver(() => {
      const scene = main.dataset.scene ?? ''
      if (root.dataset.visits?.split(',').at(-1) !== scene) root.dataset.visits += ',' + scene
    }).observe(main, { attributes: true, attributeFilter: ['data-scene'] })
    new MutationObserver(() => {
      if (Number(canvas.dataset.blend) > 0.1 && Number(canvas.dataset.blend) < 0.9)
        root.dataset.seam = 'seen'
    }).observe(canvas, { attributes: true, attributeFilter: ['data-blend'] })
  })
  await page.locator('.rail button').nth(5).click()
  await expect(page.locator('main')).toHaveAttribute('data-scene', '5', { timeout: 20_000 })
  await expect(page.locator('.rail button[aria-current="step"]')).toHaveText('05')
  await expect(page.locator('html')).toHaveAttribute('data-seam', 'seen')
  await expect.poll(() => page.locator('html').getAttribute('data-visits')).toContain('2,3,4,5')
  await expect(page.locator('canvas')).toHaveAttribute('data-offset', '5.0000', { timeout: 20_000 })
  await expect
    .poll(async () => Number(await page.locator('canvas').getAttribute('data-take')))
    .toBeGreaterThan(0.5)
  await expect
    .poll(async () => Number(await page.locator('canvas').getAttribute('data-take')), {
      timeout: 20_000,
    })
    .toBeLessThan(0.1)
  await page.locator('.rail button').nth(2).click()
  await expect(page.locator('main')).toHaveAttribute('data-scene', '2', { timeout: 20_000 })
  await expect.poll(() => page.locator('html').getAttribute('data-visits')).toContain('5,4,3,2')
})

test('the rail can interrupt travel, take over from the maze and reach a responsive face', async ({
  page,
}) => {
  test.setTimeout(120000)
  await page.setViewportSize({ width: 800, height: 560 })
  const warnings: string[] = []
  page.on('console', (message) => {
    if (/THREE\.Clock|metadataBase/.test(message.text())) warnings.push(message.text())
  })
  await page.goto('/?measure')
  const canvas = page.locator('canvas')
  const rail = page.locator('.rail button')
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ready', { timeout: 45000 })
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https?:\/\//)
  await rail.nth(1).click()
  const position = async () => Number(await canvas.getAttribute('data-offset'))
  await expect.poll(position, { timeout: 30000 }).toBeCloseTo(0.91, 3)
  await page.keyboard.down('w')
  await expect.poll(position).toBeGreaterThan(0.93)
  await page.keyboard.up('w')
  await rail.nth(6).click()
  await expect.poll(position, { timeout: 30000 }).toBeGreaterThan(1.6)
  await rail.nth(3).click()
  await expect.poll(position, { timeout: 30000 }).toBeCloseTo(3, 3)
  await page.keyboard.down('NumpadAdd')
  const amount = async () => Number(await canvas.getAttribute('data-dispersion'))
  await expect.poll(amount).toBeGreaterThan(0.2)
  await page.keyboard.up('NumpadAdd')
  await expect.poll(amount).toBeLessThan(0.01)
  await rail.nth(1).click()
  await expect.poll(position, { timeout: 30000 }).toBeCloseTo(0.91, 3)
  await rail.nth(0).click()
  await expect.poll(position, { timeout: 30000 }).toBeLessThan(0.2)
  expect(warnings).toEqual([])
})
