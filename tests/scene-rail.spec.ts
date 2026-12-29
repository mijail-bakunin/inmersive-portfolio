import { test, expect } from '@playwright/test'

test('numbered navigation crosses intermediate scenes and their transitions in both directions', async ({ page }) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 800, height: 520 })
  await page.goto('/?measure&scene=2')
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ready', { timeout: 45_000 })
  await expect(page.locator('main')).toHaveAttribute('data-scene', '2')
  await page.evaluate(() => {
    const main=document.querySelector('main')!
    const canvas=document.querySelector('canvas')!
    const root=document.documentElement
    root.dataset.visits=main.dataset.scene
    new MutationObserver(() => {
      const scene=main.dataset.scene ?? ''
      if (root.dataset.visits?.split(',').at(-1)!==scene) root.dataset.visits+=','+scene
    }).observe(main,{attributes:true,attributeFilter:['data-scene']})
    new MutationObserver(() => {
      if (Number(canvas.dataset.blend)>.1 && Number(canvas.dataset.blend)<.9) root.dataset.seam='seen'
    }).observe(canvas,{attributes:true,attributeFilter:['data-blend']})
  })
  await page.locator('.rail button').nth(5).click()
  await expect(page.locator('main')).toHaveAttribute('data-scene','5',{timeout:20_000})
  await expect(page.locator('.rail button[aria-current="step"]')).toHaveText('05')
  await expect(page.locator('html')).toHaveAttribute('data-seam','seen')
  await expect.poll(() => page.locator('html').getAttribute('data-visits')).toContain('2,3,4,5')
  await expect(page.locator('canvas')).toHaveAttribute('data-offset','5.0000',{timeout:20_000})
  await expect.poll(async () => Number(await page.locator('canvas').getAttribute('data-take'))).toBeGreaterThan(.5)
  await expect.poll(async () => Number(await page.locator('canvas').getAttribute('data-take')), {
    timeout: 20_000,
  }).toBeLessThan(.1)
  await page.locator('.rail button').nth(2).click()
  await expect(page.locator('main')).toHaveAttribute('data-scene','2',{timeout:20_000})
  await expect.poll(() => page.locator('html').getAttribute('data-visits')).toContain('5,4,3,2')
})
