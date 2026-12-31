import { test, expect } from '@playwright/test'
import { room } from '../src/experience/transition'
import { visitScene } from './visitScene'

test('holding reveals muscles, the skull and bone dust, then rebuilds', async ({ page }, info) => {
  test.setTimeout(150_000)
  await page.setViewportSize({ width: 800, height: 600 })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto('/?measure')
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ready', { timeout: 45_000 })
  await visitScene(page, room.human)
  const canvas = page.locator('canvas')
  const amount = async () => Number(await canvas.getAttribute('data-dispersion'))
  const hold = page.locator('.interact')
  await expect(hold).toBeVisible()
  await page.waitForTimeout(1200)
  expect(await amount()).toBeLessThan(0.005)
  await page.screenshot({ path: info.outputPath('portrait.jpg') })
  await hold.hover()
  await page.mouse.down()
  for (const [threshold, name] of [
    [0.39, 'anatomy'],
    [0.77, 'skull'],
    [0.95, 'dust'],
  ] as const) {
    await expect.poll(amount, { timeout: 30_000, intervals: [100, 200] }).toBeGreaterThan(threshold)
    await page.screenshot({ path: info.outputPath(name + '.jpg') })
  }
  await expect.poll(amount, { timeout: 30_000 }).toBe(1)
  await page.screenshot({ path: info.outputPath('empty.jpg') })
  await page.mouse.up()
  await expect.poll(amount, { timeout: 20_000 }).toBeLessThan(0.005)
  expect(errors).toEqual([])
})

test('holding the portrait itself starts the sequence and releasing reverses it', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 })
  await page.goto('/?measure')
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ready', { timeout: 45_000 })
  await visitScene(page, room.human)
  const canvas = page.locator('canvas')
  const amount = async () => Number(await canvas.getAttribute('data-dispersion'))
  await page.mouse.move(650, 320)
  await expect
    .poll(async () => Number(await canvas.getAttribute('data-proximity')))
    .toBeGreaterThan(0.6)
  await page.mouse.down()
  await expect.poll(amount, { timeout: 20_000 }).toBeGreaterThan(0.35)
  await page.mouse.up()
  await expect.poll(amount, { timeout: 20_000 }).toBeLessThan(0.005)
})
