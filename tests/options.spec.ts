import { test, expect, type Page } from '@playwright/test'
import { positionFromProgress, progressFromPosition, room, stops } from '../src/experience/transition'
import AxeBuilder from '@axe-core/playwright'
import { visitScene } from './visitScene'

const ready = (page: Page, mode = 'static') =>
  expect(page.locator('main')).toHaveAttribute('data-state', mode, {
    timeout: 45_000,
  })

const threshold = async (page: Page) =>
  Math.round(
    100 *
      positionFromProgress(
        await page.evaluate(() => scrollY / (document.documentElement.scrollHeight - innerHeight)),
      ),
  )

test('header switches locale and theme independently, persists them and translates dialogs', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?static')
  await ready(page)

  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await page.getByLabel('Language', { exact: true }).selectOption('es')
  await expect(page.locator('h1')).toContainText('Geometría')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')

  await page.getByLabel('Usar tema claro').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  await page.reload()
  await ready(page)

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.locator('.language select')).toHaveValue('es')
  await expect(page).toHaveTitle(/Estudio creativo/)

  await visitScene(page, room.gallery)

  await expect(page.locator('main')).toHaveAttribute('data-scene', String(room.gallery))

  await page.getByRole('button', { name: /Inteligencia artificial/ }).click()
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Detalles del proyecto')

  await page.getByLabel('Proyecto siguiente').click()
  await expect(page.locator('dialog.details h2')).toHaveText('Experiencias interactivas')

  await page.keyboard.press('Escape')
  await page.keyboard.press('End')

  await page.getByRole('button', { name: 'Iniciar un proyecto' }).click()

  await page.getByLabel('Nombre').fill('Estudio de prueba')
  await page.getByLabel('Correo electrónico').fill('hola@example.org')
  await page.getByLabel('Tipo de proyecto').selectOption('Diseño digital')
  await page.getByLabel('Mensaje').fill('Necesitamos una experiencia digital interactiva.')

  await page.getByRole('button', { name: 'Preparar correo' }).click()

  await expect(page.getByRole('status').last()).toHaveText(
    'Se abrió un borrador en tu aplicación de correo. Enviá el mensaje para completar el contacto.',
  )

  await page.keyboard.press('Escape')

  await page.getByLabel('Usar tema oscuro').click()
  await page.getByLabel('Idioma', { exact: true }).selectOption('en')

  await expect(page.getByRole('button', { name: 'Start a project' })).toBeVisible()

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('keyboard reaches a stop in under one second and accepts fast, opposite gestures', async ({
  page,
}) => {
  await page.goto('/?static')
  await ready(page)

  const elapsed = await page.evaluate(async (target) => {
    const now = performance.now()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))

    while (
      scrollY < (document.documentElement.scrollHeight - innerHeight) * target * 0.9996 &&
      performance.now() - now < 1800
    ) {
      await new Promise((r) => requestAnimationFrame(r))
    }

    return performance.now() - now
  }, progressFromPosition(0.91))

  expect(elapsed).toBeLessThan(1000)

  await expect.poll(() => threshold(page)).toBe(91)

  await visitScene(page, room.entrance)
  await expect.poll(() => threshold(page)).toBe(200)

  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect.poll(() => threshold(page)).toBe(400)

  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowUp')
  await expect.poll(() => threshold(page)).toBe(400)

  await page.keyboard.press('ArrowUp')
  await expect.poll(() => threshold(page)).toBe(300)
})

test('pointer activates and releases the particle and mesh response in five interactive rooms', async ({
  page,
}, info) => {
  test.setTimeout(170000)

  await page.setViewportSize({
    width: 792,
    height: 504,
  })

  const errors: string[] = []

  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
    }
  })

  await page.goto('/?measure')
  await ready(page, 'ready')

  const canvas = page.locator('canvas')
  const original = await canvas.elementHandle()

  const hit = async () => Number(await canvas.getAttribute('data-proximity'))

  const points = [
    [0.75, 0.49],
    [0.73, 0.46],
    [0.51, 0.49],
    [0.5, 0.35],
    [0.69, 0.54],
  ]

  for (const [i, [x, y]] of points.entries()) {
    await page.mouse.move(24, 120)

    await page.evaluate(
      (n) => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * n),
      progressFromPosition(i + 2),
    )

    await expect
      .poll(async () => Math.abs(Number(await canvas.getAttribute('data-offset')) - (i + 2)))
      .toBeLessThan(0.003)

    await expect(canvas).toHaveAttribute('data-take', '0.000')

    await page.mouse.move(792 * x, 504 * y)
    await expect.poll(hit).toBeGreaterThan(0.63)

    await expect(page.locator('html')).toHaveAttribute(
      'data-action',
      i === 1 ? 'hold' : i === 2 ? 'open' : 'probe',
    )

    await page.screenshot({
      path: info.outputPath('hover-' + i + '.jpg'),
    })

    await page.mouse.move(22, 125)
    await expect.poll(hit).toBeLessThan(0.08)
  }

  const before = await threshold(page)

  await page.locator('.theme').click()
  await page.locator('.language select').selectOption('es')

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  expect(await threshold(page)).toBe(before)

  expect(await original?.evaluate((c) => c === document.querySelector('canvas'))).toBe(true)

  expect(errors).toEqual([])
})

test('opt-in soundtrack produces scheduled notes and the master fades to silence', async ({ page }) => {
  await page.addInitScript(() => {
    const audio = window.AudioContext

    Object.defineProperty(window, 'AudioContext', {
      value: class extends audio {
        first = true

        override createGain() {
          const gain = super.createGain()

          if (this.first) {
            this.first = false

            const meter = this.createAnalyser()

            gain.connect(meter)

            const samples = new Float32Array(1024)

            window.setInterval(() => {
              meter.getFloatTimeDomainData(samples)

              document.body.dataset.peak = String(Math.max(...samples))
            }, 60)
          }

          return gain
        }

        override createOscillator() {
          document.body.dataset.notes = String(Number(document.body.dataset.notes ?? 0) + 1)

          return super.createOscillator()
        }
      },
    })
  })

  await page.goto('/?static')
  await ready(page)

  const peak = () => page.evaluate(() => Number(document.body.dataset.peak ?? 0))

  const notes = () => page.evaluate(() => Number(document.body.dataset.notes ?? 0))

  expect(await notes()).toBe(0)

  await page.locator('.sound').click()

  await expect.poll(notes).toBeGreaterThan(12)
  await expect.poll(peak).toBeGreaterThan(0.003)

  const first = await notes()

  await expect.poll(notes).toBeGreaterThan(first)

  await page.locator('.sound').click()

  await expect.poll(peak).toBeLessThan(0.0001)
})

test('light Spanish views and header fit phone and landscape layouts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?static')
  await ready(page)

  await page.locator('.language select').selectOption('es')
  await page.locator('.theme').click()

  const failures: string[] = []

  for (const [w, h] of [
    [360, 800],
    [844, 390],
    [1280, 780],
  ]) {
    await page.setViewportSize({
      width: w,
      height: h,
    })

    // Give the browser two animation frames to process viewport
    // changes and resize handlers before requesting a scroll position.
    await page.evaluate(async () => {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve())
        })
      })
    })

    for (const i of stops) {
      await visitScene(page, i)

      await expect(page.locator('main')).toHaveAttribute('data-scene', String(i))

      const outside = await page.evaluate(() =>
        [...document.querySelectorAll('header,.brand,.language,.theme,.sound,.copy,.projects')]
          .filter((el) => {
            const r = el.getBoundingClientRect()

            return r.left < -0.5 || r.right > innerWidth + 1 || r.top < 0 || r.bottom > innerHeight + 1
          })
          .map((el) => el.className),
      )

      expect(outside).toEqual([])

      if (w === 1280) {
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()

        failures.push(...results.violations.map((v) => v.id + ' ' + v.nodes.map((n) => n.target)))
      }
    }
  }

  expect(failures).toEqual([])
})
