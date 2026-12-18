import { test, expect } from '@playwright/test'

test.use({ hasTouch: true, viewport: { width: 375, height: 812 }, serviceWorkers: 'block' })
test('Phone inputs stay readable without disabling pinch zoom', async ({ page, browserName }) => {
  test.skip(
    browserName === 'firefox',
    'Firefox desktop emulation does not model mobile pointer media queries',
  )
  await page.route('https://openrouter.ai/**', (r) => r.fulfill({ json: { data: [] } }))
  await page.goto('/')
  await page.locator('main[aria-busy=false]').waitFor()
  await expect(page.locator('meta[name=viewport]')).not.toHaveAttribute(
    'content',
    /maximum-scale|user-scalable=no/,
  )
  await expect(page.locator('.bar .export')).toHaveCSS('touch-action', 'manipulation')
  await expect(page.locator('.picture')).toHaveCSS('touch-action', 'pinch-zoom')
  const readable = async () => {
    const fields = page.locator(
      'textarea:visible,input:not([type=range],[type=checkbox],[type=file]):visible',
    )
    await fields.first().waitFor()
    const sizes = await fields.evaluateAll((nodes) =>
      nodes.map((el) => parseFloat(getComputedStyle(el).fontSize)),
    )
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(16)
    await fields.first().focus()
    expect(await page.evaluate(() => window.visualViewport?.scale)).toBeCloseTo(1)
  }
  await page.locator('.connect').tap()
  await page.locator('#provider-openai').tap()
  await readable()
  await page.keyboard.press('Escape')
  await page.locator('.colorInput').tap()
  await readable()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Emerald Green', exact: true }).tap()
  await page.locator('.refinements button').first().tap()
  await readable()
})
