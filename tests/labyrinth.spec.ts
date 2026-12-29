import { test, expect } from '@playwright/test'
import { room } from '../src/experience/transition'

test('the passage follows normal navigation in both directions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?scene=' + room.labyrinth)
  await expect(page.locator('main')).toHaveAttribute('data-scene', String(room.labyrinth))
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('main')).toHaveAttribute('data-scene', String(room.entrance))
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('main')).toHaveAttribute('data-scene', String(room.labyrinth))
  await expect(page.locator('.lab-skip, .lab-caption, video')).toHaveCount(0)
})
