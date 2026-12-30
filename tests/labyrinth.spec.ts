import { test, expect, type Page } from '@playwright/test'
import { progressFromPosition } from '../src/experience/transition'
import { handRest } from '../src/experience/labPath'

async function camera(page: Page) {
  return page.locator('canvas').evaluate((canvas) => {
    const [x, y, z, pitch, yaw] = canvas.dataset.camera!.split(',').map(Number)
    return { x, y, z, pitch, yaw, offset: Number(canvas.dataset.offset) }
  })
}

async function start(page: Page) {
  await page.goto('/?measure&scene=1')
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ready', { timeout: 60_000 })
  await expect(page.locator('canvas')).toHaveAttribute('data-camera', /,/)
  await expect.poll(async () => (await camera(page)).offset).toBeCloseTo(0.91, 3)
}

async function seek(page: Page, position: number) {
  await page.evaluate(
    (fraction) => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * fraction),
    progressFromPosition(position),
  )
  await expect.poll(async () => (await camera(page)).offset).toBeCloseTo(position, 3)
}

// Observe the actual camera. A sidestep or a turn does not need to change scroll position.
async function move(page: Page, key: string, axis: 'x' | 'z' | 'yaw', delta: number) {
  const before = (await camera(page))[axis]
  await page.keyboard.down(key)
  try {
    await expect
      .poll(async () => ((await camera(page))[axis] - before) * Math.sign(delta), { intervals: [50] })
      .toBeGreaterThan(Math.abs(delta))
  } finally {
    await page.keyboard.up(key)
  }
}

test('arrows and WASD walk relative to the direction of view', async ({ page }) => {
  await start(page)
  await expect(page.locator('canvas')).toHaveAttribute('data-curve', '0')
  await expect(page.locator('.lab-copy')).toBeVisible()
  await move(page, 'ArrowUp', 'z', -1.8)
  await expect(page.locator('.lab-copy')).toHaveCSS('opacity', '0')
  await move(page, 's', 'z', 0.32)
  await move(page, 'w', 'z', -0.32)
  await move(page, 'ArrowDown', 'z', 0.32)
  await move(page, 'ArrowRight', 'x', 0.32)
  await move(page, 'a', 'x', -0.32)
  await move(page, 'ArrowLeft', 'x', -0.32)
  await move(page, 'd', 'x', 0.32)
  expect((await camera(page)).yaw).toBeCloseTo(0, 2)

  await page.mouse.move(320, 320)
  await page.mouse.down()
  await page.mouse.move(530, 250, { steps: 4 })
  await page.mouse.up()
  await expect.poll(async () => (await camera(page)).yaw).toBeLessThan(-0.85)
  await expect.poll(async () => (await camera(page)).pitch).toBeGreaterThan(0.15)
  await move(page, 'w', 'x', 0.24)
  expect((await camera(page)).yaw).toBeLessThan(-0.85)
  await move(page, 'q', 'yaw', 0.2)
  await move(page, 'e', 'yaw', -0.2)
  await expect(page.locator('main')).toHaveAttribute('data-scene', '1')
})

test('the hand rests on the rim until the visitor continues, and the dive reverses', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await page.setViewportSize({ width: 720, height: 480 })
  await start(page)
  await seek(page, 1.739)
  const position = async () => (await camera(page)).offset
  const wait = { timeout: 40_000, intervals: [100, 200] }
  await page.keyboard.down('w')
  await expect.poll(position, wait).toBeGreaterThan(1.755)
  await page.keyboard.up('w')
  await expect.poll(position, wait).toBeCloseTo(handRest, 3)
  const rest = await camera(page)
  expect(rest.pitch).toBeLessThan(-0.55)
  await page.waitForTimeout(1300)
  expect(await position()).toBeCloseTo(handRest, 3)

  await page.keyboard.down('ArrowUp')
  // Check the falling camera before the renderer starts compositing The Entrance.
  await expect.poll(async () => (await camera(page)).y, wait).toBeLessThan(rest.y - 0.18)
  await expect.poll(position, wait).toBeGreaterThan(1.865)
  await page.keyboard.up('ArrowUp')
  await page.keyboard.down('s')
  await expect.poll(position, wait).toBeLessThan(1.845)
  await page.keyboard.up('s')
  await page.keyboard.down('w')
  await expect.poll(position, wait).toBe(2)
  await page.keyboard.up('w')
  await expect(page.locator('main')).toHaveAttribute('data-scene', '2')
  await page.keyboard.down('ArrowUp')
  await expect.poll(position, wait).toBeLessThan(1.974)
  await page.keyboard.up('ArrowUp')
  expect(await position()).toBeGreaterThan(1.85)
  await expect(page.locator('main')).toHaveAttribute('data-scene', '1')
})

test.describe('touch and reflection', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test('two fingers walk and look simultaneously and the camera requires consent', async ({ page }) => {
    await start(page)
    const session = await page.context().newCDPSession(page)
    const touch = (
      type: 'touchStart' | 'touchMove' | 'touchEnd',
      touchPoints: { x: number; y: number; id: number }[],
    ) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
    const initial = await camera(page)
    await touch('touchStart', [
      { id: 1, x: 105, y: 527 },
      { id: 2, x: 225, y: 453 },
    ])
    await touch('touchMove', [
      { id: 1, x: 105, y: 442 },
      { id: 2, x: 296, y: 417 },
    ])
    await expect.poll(async () => (await camera(page)).z).toBeLessThan(initial.z - 0.4)
    await expect.poll(async () => (await camera(page)).yaw).toBeLessThan(-0.25)
    await expect.poll(async () => (await camera(page)).pitch).toBeGreaterThan(0)
    await touch('touchEnd', [])
    await session.detach()
    await page.waitForTimeout(750)
    const stopped = await camera(page)
    await page.waitForTimeout(480)
    expect((await camera(page)).z).toBeCloseTo(stopped.z, 1)
    await seek(page, 1.77)
    const dialog = page.getByRole('dialog', { name: 'The reflection' })
    await expect(dialog).toBeHidden()
    await page.getByRole('button', { name: 'The reflection' }).tap()
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Continue without camera' }).tap()
    await expect(dialog).toBeHidden()
  })

  test('live camera stops when leaving the passage', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        value: async () => {
          document.body.dataset.cameraCalls = '1'
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 256
          const ctx = canvas.getContext('2d')!
          const draw = () => {
            ctx.fillStyle = '#c89070'
            ctx.fillRect(0, 0, 256, 256)
          }
          draw()
          const media = canvas.captureStream(15)
          const timer = window.setInterval(draw, 60)
          const track = media.getVideoTracks()[0]!
          const stop = track.stop.bind(track)
          track.stop = () => {
            clearInterval(timer)
            stop()
            document.body.dataset.cameraStopped = 'true'
          }
          return media
        },
      })
    })
    await start(page)
    await seek(page, 1.77)
    await page.getByRole('button', { name: 'The reflection' }).tap()
    await expect(page.locator('body')).not.toHaveAttribute('data-camera-calls', '1')
    await page.getByRole('button', { name: 'Enable camera' }).tap()
    await expect(page.getByRole('dialog', { name: 'The reflection' })).toBeHidden()
    await expect(page.locator('body')).toHaveAttribute('data-camera-calls', '1')
    await page.locator('.rail button').nth(2).tap()
    await expect(page.locator('body')).toHaveAttribute('data-camera-stopped', 'true', {
      timeout: 30_000,
    })
  })
})

test('keyboard alone reaches the reflection through every turn without seeking', async ({ page }) => {
  test.setTimeout(240_000)
  await page.setViewportSize({ width: 480, height: 320 })
  await start(page)
  // These are the physical coordinates of each junction. Only the keyboard
  // drives the camera, from the first arch all the way to the basin.
  for (const [key, target] of [
    ['ArrowUp', 43.8],
    ['d', 7.8],
    ['w', 38.6],
    ['ArrowLeft', 2.6],
    ['ArrowUp', 28.2],
    ['a', -2.6],
    ['w', 23],
    ['ArrowRight', 0],
  ] as const) {
    const axis = key === 'w' || key === 'ArrowUp' ? 2 : 0
    const sign = key === 'd' || key === 'ArrowRight' ? 1 : -1
    await page.keyboard.down(key)
    try {
      await page.waitForFunction(
        ({ axis, target, sign }) => {
          const pose = document.querySelector('canvas')!.dataset.camera!.split(',').map(Number)
          return (pose[axis] - target) * sign >= -0.42
        },
        { axis, target, sign },
        { timeout: 65_000 },
      )
    } finally {
      await page.keyboard.up(key)
    }
    await expect(page.locator('main')).toHaveAttribute('data-scene', '1')
  }
  await page.keyboard.down('w')
  try {
    await page.waitForFunction(() => Number(document.querySelector('canvas')!.dataset.offset) > 1.752)
  } finally {
    await page.keyboard.up('w')
  }
  await expect
    .poll(async () => (await camera(page)).offset, { timeout: 30_000 })
    .toBeCloseTo(handRest, 3)
})
