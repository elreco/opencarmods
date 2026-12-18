import { test, expect } from '@playwright/test'
test('First visit caches the studio for offline configuration', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Playwright offline service worker coverage uses Chromium')
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  try {
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: 'Emerald Green', exact: true }).click({ timeout: 8000 })
    await expect(page.locator('.chip')).toContainText('Emerald Green')
    await expect(page.locator('.picture img').first()).toHaveAttribute('src', '/gt3.webp')
  } finally {
    await context.setOffline(false)
  }
})
