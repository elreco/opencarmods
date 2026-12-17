import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
test.use({ serviceWorkers: 'block' })
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('.picture img').first()).toBeVisible()
  await expect(page.locator('.strip .chosen')).toHaveText('Lava Orange')
})
test('Paint, save, reopen, compare and export', async ({ page }) => {
  await page.getByTitle('Emerald Green').click()
  await page.getByText('Apply', { exact: true }).click()
  // The orange key used to tint the sunlit wall and brake calipers.
  const protectedPixels = await page.locator('.strip img').evaluateAll(async (elements) => {
    return Promise.all(
      [elements[2], elements[3]].map(async (el) => {
        const img = el as HTMLImageElement
        await img.decode()
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0)
        return [
          [300, 273],
          [861, 589],
          [1400, 800],
        ].map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data))
      }),
    )
  })
  expect(protectedPixels[0]).toEqual(protectedPixels[1])
  await expect(page.locator('.strip .chosen')).toHaveText('Emerald Green')
  await page.getByTitle('Save', { exact: true }).click()
  await expect(page.locator('.car').first()).toBeVisible()
  await page.reload()
  await expect(page.locator('.strip .chosen')).toHaveText('Emerald Green')
  await page.getByText('Compare', { exact: true }).click()
  await expect(page.locator('.slider')).toBeVisible()
  await page.getByText('Side by side').click()
  await expect(page.locator('.pair img')).toHaveCount(2)
  await page.getByText('Done', { exact: true }).click()
  await page.locator('.bar .export').click()
  const download = page.waitForEvent('download')
  await page.getByText('Download image').click()
  const png = await download
  expect(png.suggestedFilename()).toMatch(/png$/)
  const saved = page.waitForEvent('download')
  await page.getByText('Save project file').click()
  const path = await (await saved).path()
  await page.keyboard.press('Escape')
  await page.getByTitle('Undo', { exact: true }).click()
  await expect(page.locator('.strip .chosen')).toHaveText('Lava Orange')
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: 'p.opencarmods', mimeType: 'application/zip', buffer: await readFile(path) })
  await expect(page.locator('.strip .chosen')).toHaveText('Emerald Green')
})
test('Mobile, all categories and consent before generation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  let sent = 0
  await page.route('**/api/edit', async (route) => {
    sent++
    expect(route.request().postDataJSON().prompt).toContain('spoiler')
    await route.fulfill({ json: { image: '/wheels.webp' } })
  })
  await page.locator('.connect').click()
  await page.getByText('OpenAI', { exact: true }).click()
  await page.locator('input[type=password]').fill('test-only')
  await page.getByText('Use this connection').click()
  for (let i = 0; i < 9; i++) {
    await page.locator('aside button').nth(i).click()
    await expect(page.locator('.inspector h2')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  }
  await page.locator('.note textarea').fill('Add a spoiler')
  await page.locator('.generate .primary').click()
  expect(sent).toBe(0)
  await expect(page.locator('svg[class*="sparkle"]')).toHaveCount(0)
  await page.getByText('Send & generate').click()
  await expect(page.locator('.strip .chosen')).toHaveText('AI prompt')
  expect(sent).toBe(1)
  await page.locator('.lang').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(page.locator('.generate .primary')).toHaveText('Générer un aperçu')
})
test('Upload, brush, redact and preserve source', async ({ page }) => {
  await page.locator('input[type=file]').first().setInputFiles('apps/web/public/silver.webp')
  await expect(page.locator('.title span')).toHaveText('silver')
  await page.getByText('Mask', { exact: true }).click()
  await page.locator('.picture canvas').click()
  await page.getByText('Redact', { exact: true }).click()
  await expect(page.locator('.strip .chosen')).toHaveText('Redacted')
  await page.getByTitle('Undo', { exact: true }).click()
  await expect(page.locator('.strip .chosen')).toHaveText('Original')
})
test('The photo stays visible as tools scroll and the whole dashboard fits the viewport', async ({
  page,
}) => {
  const stage = page.locator('.stage')
  const generate = page.locator('.generate .primary')
  for (const [width, height] of [
    [1440, 900],
    [1280, 720],
    [1024, 768],
    [390, 844],
    [740, 375],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(generate).toBeInViewport({ ratio: 1 })
    await expect(stage).toBeInViewport({ ratio: 1 })
    expect(
      await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ]),
    ).toEqual([width, height])
    const start = await stage.boundingBox()
    await page.locator('.form').evaluate((node) => (node.scrollTop = node.scrollHeight))
    expect(await stage.boundingBox()).toEqual(start)
  }
})
test('Browsing paint finishes leaves the selected finish unchanged', async ({ page }) => {
  const active = page.locator('.finishes [aria-pressed=true]')
  await expect(active).toHaveText('Gloss')
  await page.locator('.more').click()
  await expect(page.locator('.finishes button')).toHaveCount(6)
  await expect(active).toHaveText('Gloss')
  await page.getByText('Pearl', { exact: true }).click()
  await page.locator('.more').click()
  await expect(active).toHaveText('Pearl')
})
