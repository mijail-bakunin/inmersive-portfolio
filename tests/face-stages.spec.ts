import { test, expect } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import { room } from '../src/experience/transition'
import { visitScene } from './visitScene'

test('holding reveals muscles, the skull and dust, then rebuilds', async ({ page }, info) => {
  test.setTimeout(150_000)
  await page.setViewportSize({ width: 800, height: 600 })
  const errors: string[] = []
  const requests = new Set<string>()
  page.on('request', (request) => requests.add(new URL(request.url()).pathname))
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
  await expect(canvas).toHaveAttribute('data-take', '0.000')
  expect(await amount()).toBeLessThan(0.005)
  // Read each rendered frame before the browser clears the WebGL drawing buffer.
  // A round trip to Playwright may take longer than a layer stays visible.
  const stages = [
    ['portrait', 0, 0],
    ['muscles', 0.32, 0.48],
    ['skull', 0.74, 0.81],
    ['dust', 0.9, 0.98],
  ] as const
  const captures = await canvas.evaluateHandle((element, layers) => {
    if (!(element instanceof HTMLCanvasElement)) throw new Error('Expected the WebGL canvas')
    const frames: Record<string, string> = {}
    const observer = new MutationObserver(() => {
      const progress = Number(element.dataset.dispersion)
      for (const [name, from, to] of layers) {
        if (progress >= from && progress <= to && !frames[name]) {
          frames[name] = element.toDataURL('image/jpeg', 0.92).split(',')[1]
        }
      }
      if (progress === 1) observer.disconnect()
    })
    observer.observe(element, { attributes: true, attributeFilter: ['data-dispersion'] })
    return frames
  }, stages)
  await hold.hover()
  await expect.poll(() => captures.evaluate((frames) => Boolean(frames.portrait))).toBe(true)
  await page.mouse.down()
  await expect.poll(amount, { timeout: 30_000 }).toBe(1)
  await page.screenshot({ path: info.outputPath('empty.jpg') })
  await page.mouse.up()
  await expect.poll(amount, { timeout: 20_000 }).toBeLessThan(0.005)
  const frames = await captures.jsonValue()
  await captures.dispose()
  for (const [name, data] of Object.entries(frames)) {
    await writeFile(info.outputPath(name + '.jpg'), Buffer.from(data, 'base64'))
  }
  expect(Object.keys(frames)).toEqual(stages.map(([name]) => name))
  expect(new Set(Object.values(frames)).size).toBe(stages.length)
  expect(requests).not.toContain('/images/face/skin.webp')
  for (const layer of ['muscles', 'bone']) {
    expect(requests).toContain('/images/face/' + layer + '.webp')
  }
  expect([...requests].filter((path) => /^\/generated\/skull.*\.bin$/.test(path))).toEqual([])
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
  expect(await amount()).toBeLessThan(0.005)
  await page.mouse.down()
  await expect.poll(amount, { timeout: 20_000 }).toBeGreaterThan(0.35)
  await page.mouse.up()
  await expect.poll(amount, { timeout: 20_000 }).toBeLessThan(0.005)
})

test('touching + keeps the settled camera in place through the reveal', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  try {
    await page.goto('/?measure&scene=' + room.human)
    await expect(page.locator('main')).toHaveAttribute('data-state', 'ready', { timeout: 45_000 })
    const control = page.locator('button.interact')
    await expect(control).toBeVisible()
    const canvas = page.locator('canvas')
    await expect(canvas).toHaveAttribute('data-take', '0.000')
    await expect
      .poll(async () => Number(await canvas.getAttribute('data-offset')))
      .toBeCloseTo(room.human, 2)
    const camera = await canvas.getAttribute('data-camera')
    const touch = await page.context().newCDPSession(page)
    const point = await control.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
    const amount = async () => Number(await canvas.getAttribute('data-dispersion'))
    await expect.poll(amount).toBeGreaterThanOrEqual(0.77)
    expect(await canvas.getAttribute('data-camera')).toBe(camera)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect.poll(amount).toBe(0)
  } finally {
    await page.close()
  }
})
