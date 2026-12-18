import { test, expect } from '@playwright/test'

test('share a comparison without sending photos or using an AI key', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (req) => {
    if (req.url().includes('/api/')) requests.push(req.url())
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      value: ({ url }: { url: string }) => (document.title = url),
    })
  })
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/try/?angle=front&split=33&from=github&ignore=private')
    await expect(page.getByRole('slider')).toHaveValue('33')
    await expect(page.locator('#before')).toHaveAttribute('src', '/demo/front-before.jpg')
    await page.getByRole('button', { name: 'Rear ¾' }).click()
    await page.getByRole('slider').press('ArrowRight')
    await page.getByRole('button', { name: 'Share' }).click()
    expect(await page.title()).toMatch(/\/try\/\?angle=rear&split=34&from=share$/)
    await page.goto(await page.title())
    await expect(page.locator('#after')).toHaveAttribute('src', '/demo/rear-after.jpg')
    await expect(page.getByRole('slider')).toHaveValue('34')
    await expect(page.locator('#source')).toHaveAttribute(
      'href',
      'https://github.com/elreco/opencarmods',
    )
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
  expect(requests).toEqual([])
})
