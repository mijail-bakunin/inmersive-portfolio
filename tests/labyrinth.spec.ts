import { test, expect } from '@playwright/test'
import { labyrinthPlan } from '../src/experience/labyrinthLayout'
import { room } from '../src/experience/transition'

test('keyboard exploration reaches the altar and releases the optional camera', async ({ page }) => {
  test.setTimeout(120000)
  const shaderErrors: string[] = []
  page.on('console', message => {
    if (/THREE\.WebGLProgram|Shader Error|GL_INVALID|VALIDATE_STATUS/.test(message.text()))
      shaderErrors.push(message.text())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { value: async () => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 64
      const context = canvas.getContext('2d')!
      let active = true
      const draw = () => {
        if (!active) return
        context.fillStyle = '#888'
        context.fillRect(0, 0, 64, 64)
        requestAnimationFrame(draw)
      }
      draw()
      const stream = canvas.captureStream(10)
      for (const track of stream.getTracks()) {
        const stop = track.stop.bind(track)
        track.stop = () => { active = false; document.body.dataset.cameraStopped = 'true'; stop() }
      }
      return stream
    } })
  })
  await page.goto('/?scene=' + room.labyrinth)
  await expect(page.locator('main')).toHaveAttribute('data-exploring', 'true', { timeout: 45000 })
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ready', { timeout: 45000 })
  await expect(page.locator('.lab-controls button')).toHaveCount(0)
  const queue: [number, number, string[]][] = [[6, 0, []]]
  const seen = new Set<string>()
  let route: string[] = []
  while (queue.length) {
    const [x, y, path] = queue.shift()!, key = x + ',' + y
    if (seen.has(key) || labyrinthPlan[y]?.[x] !== '.') continue
    seen.add(key)
    if (x === 6 && y === 12) { route = path; break }
    queue.push([x + 1, y, [...path, 'd']], [x - 1, y, [...path, 'a']],
      [x, y + 1, [...path, 'w']], [x, y - 1, [...path, 's']])
  }
  const steps = [...Array<string>(7).fill('w'), ...route.flatMap(d => [d, d]), ...Array<string>(4).fill('w')]
  await page.evaluate(steps => {
    for (const key of steps) window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  }, steps)
  await expect(page.getByText(/Hold Space or press and hold the rim/)).toBeVisible()
  await page.keyboard.down('Space')
  await expect(page.locator('main')).toHaveAttribute('data-scene', String(room.entrance), { timeout: 90000 })
  await page.keyboard.up('Space')
  await expect(page.locator('body')).toHaveAttribute('data-camera-stopped', 'true')
  expect(shaderErrors).toEqual([])
  await page.locator('.rail button').nth(room.labyrinth).click()
  await expect(page.getByText(/Hold Space or press and hold the rim/)).toBeVisible()
  await page.getByRole('button', { name: 'Skip labyrinth' }).click()
  await expect(page.locator('main')).toHaveAttribute('data-scene', String(room.entrance))
})

test('the still view supports a touch hold when camera permission is denied', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    if (navigator.mediaDevices) Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => { throw new Error('Permission denied') },
    })
  })
  await page.goto('/?static&scene=' + room.entrance)
  await expect(page.locator('main')).toHaveAttribute('data-scene', String(room.entrance))
  await page.locator('.rail button').nth(room.labyrinth).click()
  await expect(page.locator('.lab-altar-poster')).toBeVisible()
  await page.locator('.stage').dispatchEvent('pointerdown', {
    pointerId: 1, pointerType: 'touch', clientX: 490, clientY: 440,
  })
  await expect(page.getByText(/Camera unavailable/)).toBeVisible()
  await expect(page.locator('main')).toHaveAttribute('data-scene', String(room.entrance), { timeout: 15000 })
})
