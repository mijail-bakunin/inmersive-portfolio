import { test, expect } from '@playwright/test'

test('scene menu and page menu have separate destinations', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?static')
  await expect(page.locator('main')).toHaveAttribute('data-state', 'static')

  await page.getByRole('button', { name: 'Scene menu' }).click()
  const menu = page.locator('dialog.scene-menu')
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('heading', { name: 'Scenes' })).toBeVisible()
  await expect(menu.getByRole('heading', { name: 'Pages' })).toBeVisible()
  await expect(menu.locator('.menu-group').nth(0).getByRole('link')).toHaveCount(7)
  await expect(menu.locator('.menu-group').nth(0).getByRole('link').first()).toHaveAccessibleName(/00 Impossible Geometry/)
  await expect(menu.locator('.menu-group').nth(1).getByRole('link')).toHaveCount(5)

  await menu.getByRole('link', { name: /The Entrance/ }).click()
  await expect(page.locator('main')).toHaveAttribute('data-scene', '2')
  await page.getByRole('button', { name: 'Scene menu' }).click()
  await menu.locator('.menu-group').nth(1).getByRole('link', { name: /About/ }).click()
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('About the studio.')
  await expect(page.locator('.page-section')).toHaveCount(2)
  await expect(page.locator('.page-hero-image img')).toHaveAttribute('alt', /silver portrait/)
  await expect(page.getByText(/We start with the work itself/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'A clear route from brief to launch' })).toBeVisible()
  await expect(page.locator('.page-process-step')).toHaveCount(4)
  await expect(page.locator('.page-person')).toHaveCount(3)
  await expect(page.locator('.footer-socials .social-placeholder')).toHaveCount(6)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Custom digital systems/)
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /About the studio/)
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image')
  await page.getByRole('button', { name: 'Use light theme' }).click()
  await expect.poll(() => page.locator('h1').evaluate((node) => getComputedStyle(node).color)).toBe('rgb(23, 25, 29)')
})

test('all placeholder pages render, translate and stay within a phone viewport', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [slug, title] of [
    ['about', 'About the studio.'],
    ['contact', 'Start a conversation.'],
    ['articles', 'Articles and notes.'],
    ['tools', 'Tools and resources.'],
    ['credits', 'Credits.'],
  ]) {
    await page.goto('/' + slug)
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(title)
    const outside = await page.evaluate(() =>
      [...document.querySelectorAll('header,.page-content,.page-copy,.page-hero-image,.page-section,.site-footer')]
        .filter((el) => {
          const rect = el.getBoundingClientRect()
          return rect.left < -1 || rect.right > innerWidth + 1
        })
        .map((el) => el.className),
    )
    expect(outside).toEqual([])
  }
  await page.goto('/contact')
  await page.getByRole('button', { name: 'Start a project' }).click()
  await expect(page.getByRole('dialog', { name: 'Project brief' })).toBeVisible()
  await expect(page.getByLabel('Name')).toHaveAttribute('required', '')
  await expect(page.getByLabel('Email address')).toHaveAttribute('type', 'email')
  const budget = page.getByLabel('Indicative project budget')
  await expect(budget.locator('option')).toHaveCount(7)
  await expect(budget.locator('option').nth(1)).toContainText('Below US$ 500')
  await page.keyboard.press('Escape')
  await page.getByLabel('Language', { exact: true }).selectOption('es')
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Iniciemos una conversación.')
  await expect(page.locator('.page-section')).toHaveCount(2)
  await expect(page.getByRole('link', { name: 'Contacto' })).toHaveCount(0)
})

test('direct scene hashes open the requested stop', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?static#scene-4')
  await expect(page.locator('main')).toHaveAttribute('data-scene', '4')
  await expect(page).toHaveURL(/#scene-4$/)
})

test('hero project action opens the brief and the header omits contact', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?static')
  await expect(page.getByRole('button', { name: 'Contact', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Start a project' }).click()
  await expect(page.getByRole('dialog', { name: 'Project brief' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /02 The Entrance/ }).click()
  await expect(page.locator('header').getByRole('button', { name: 'Contact', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: /06 The Exit/ }).click()
  await expect(page.locator('main')).toHaveAttribute('data-scene', '6')
  await expect(page.getByRole('button', { name: 'Contact', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Start a project', exact: true })).toBeVisible()
})

test('editorial titles cycle character by character and then settle', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/about')
  const unsettled = page.locator('.page-copy .flip-board [data-locked="false"]')
  await expect.poll(() => unsettled.count(), { timeout: 5000 }).toBeGreaterThan(0)
  const activeCell = unsettled.first()
  await expect.poll(() => activeCell.evaluate((node) => {
    const style = getComputedStyle(node)
    return style.backgroundImage + ':' + style.borderWidth
  })).toBe('none:0px')
  const titleGlyphs = page.locator('.page-copy .flip-board__glyph')
  const firstTitleFrame = await titleGlyphs.allTextContents()
  await expect.poll(() => titleGlyphs.allTextContents(), { timeout: 1500 }).not.toEqual(firstTitleFrame)
  await expect.poll(() => unsettled.count(), { timeout: 6000 }).toBe(0)
})

test('scene title and selected copy words flip without visible character boxes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/?static')
  const sceneTitle = page.locator('.copy.s0 h1 .flip-board__char[data-locked="false"]')
  const sceneCopy = page.locator('.copy.s0 .scene-description .flip-board__char[data-locked="false"]')
  await expect.poll(() => sceneTitle.count(), { timeout: 5000 }).toBeGreaterThan(0)
  await expect.poll(() => sceneCopy.count(), { timeout: 5000 }).toBeGreaterThan(0)

  const activeCell = sceneTitle.first()
  await expect.poll(() => activeCell.evaluate((node) => {
    const style = getComputedStyle(node)
    return style.backgroundImage + ':' + style.borderWidth
  })).toBe('none:0px')

  const copyGlyphs = page.locator('.copy.s0 .scene-description .flip-board__glyph')
  const firstGlyphFrame = await copyGlyphs.allTextContents()
  await expect.poll(() => copyGlyphs.allTextContents(), { timeout: 1500 }).not.toEqual(firstGlyphFrame)
})
