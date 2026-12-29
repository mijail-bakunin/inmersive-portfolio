import { expect, type Page } from '@playwright/test'
import { progressFromPosition } from '../src/experience/transition'

// Position the browser at a scene for tests that exercise its contents.
export async function visitScene(page: Page, scene: number) {
  await page.evaluate((progress) => {
    window.dispatchEvent(new WheelEvent('wheel'))
    window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * progress)
  }, progressFromPosition(scene))
  await expect(page.locator('main')).toHaveAttribute('data-scene', String(scene))
}
