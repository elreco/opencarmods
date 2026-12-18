import { test, expect } from '@playwright/test'

test.use({ serviceWorkers: 'block' })
test.beforeEach(async ({ page }) => {
  await page.route('https://openrouter.ai/**', (r) => r.fulfill({ json: { data: [] } }))
  await page.goto('/')
  await page.locator('main[aria-busy=false]').waitFor()
})
test('Brush tracks the painted diameter at zoom and toggles erase, undo and box', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Zoom in').click()
  await button('Edit area').click()
  const canvas = page.locator('.picture canvas')
  const ring = page.locator('.picture .brushRing')
  const bounds = (await canvas.boundingBox())!
  const x = Math.floor(bounds.x + bounds.width / 2)
  const y = Math.floor(bounds.y + bounds.height / 2)
  await page.mouse.move(x, y)
  await expect(ring).toBeVisible()
  await page.keyboard.press(']')
  const size = page.getByRole('slider', { name: 'Brush size' })
  await expect(size).toHaveValue('4.5')
  await page.mouse.click(x, y)
  const painted = await canvas.evaluate((el: HTMLCanvasElement) => {
    const row = el.getContext('2d')!.getImageData(0, Math.floor(el.height / 2), el.width, 1).data
    let length = 0
    for (let i = 3; i < row.length; i += 4) if (row[i] >= 128) length++
    return (length * el.getBoundingClientRect().width) / el.width
  })
  const outline = (await ring.boundingBox())!
  expect(Math.abs(outline.x + outline.width / 2 - x)).toBeLessThan(1)
  expect(Math.abs(outline.y + outline.height / 2 - y)).toBeLessThan(1)
  expect(Math.abs(outline.width - painted)).toBeLessThan(2)
  expect(Math.abs(outline.height - painted)).toBeLessThan(2)
  await page.keyboard.press('e')
  await expect(button('Erase')).toHaveAttribute('aria-pressed', 'true')
  await page.mouse.click(x, y)
  const sample = () =>
    canvas.evaluate(
      (el: HTMLCanvasElement) =>
        el.getContext('2d')!.getImageData(el.width / 2, el.height / 2, 1, 1).data[3],
    )
  await expect.poll(sample).toBe(0)
  await page.keyboard.press('Control+z')
  await expect.poll(sample).toBe(255)
  await page.keyboard.press('r')
  await expect(ring).toBeHidden()
  await expect(size).toBeDisabled()
  await page.keyboard.press('b')
  await expect(ring).toBeVisible()
  await button('Brush').hover()
  await expect(ring).toBeHidden()
})
test('Studio and dialog hints replace title attributes, including keyboard focus', async ({ page }) => {
  const tip = page.getByRole('tooltip')
  await expect(page.locator('[title]')).toHaveCount(0)
  const swatch = page.getByRole('button', { name: 'Emerald Green', exact: true })
  await swatch.hover()
  await expect(tip).toHaveText('Emerald Green')
  await expect(swatch).toHaveAttribute('aria-describedby', 'studio-tip')
  await page.mouse.move(0, 0)
  await expect(tip).toHaveCount(0)
  await page.getByRole('button', { name: 'Edit area', exact: true }).click()
  await page.getByRole('button', { name: 'Brush', exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(tip).toHaveText('Erase · E')
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await page.locator('.versionsButton').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Close', exact: true }).hover()
  await expect(tip).toHaveText('Close')
  await expect(page.locator('[title]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(tip).toHaveCount(0)
})
test('The background protection brush uses the same ring and shortcuts', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  await page.locator('.versionsButton').click()
  await page.getByText('Change background', { exact: true }).click()
  await page.getByText('Adjust', { exact: true }).click({ timeout: 20000 })
  const canvas = page.locator('.scenePhoto canvas')
  await canvas.hover()
  const ring = page.locator('.scenePhoto .brushRing')
  await expect(ring).toBeVisible()
  await page.keyboard.press('e')
  await expect(page.locator('.sceneTools [aria-pressed=true]')).toHaveAccessibleName('Erase')
  await page.keyboard.down('Alt')
  await page.mouse.wheel(0, -100)
  await page.keyboard.up('Alt')
  await expect(page.locator('.sceneTools input')).toHaveValue('3.5')
  await page.locator('.sceneStatus button').click()
  await expect(ring).toHaveCount(0)
})
