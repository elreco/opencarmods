import { pick } from './pick'
import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
test.use({ serviceWorkers: 'block' })
test.beforeEach(async ({ page }) => {
  const image =
    'data:image/webp;base64,' + (await readFile('apps/web/public/wheels.webp')).toString('base64')
  await page.route('**/api/product', (r) =>
    r.fulfill({
      json: {
        item: {
          id: 'oz-ultraleggera',
          name: 'Ultraleggera',
          brand: 'OZ Racing',
          target: 1,
          quantity: 4,
          url: r.request().postDataJSON().url,
        },
        image,
      },
    }),
  )
  await page.route('https://openrouter.ai/**', (r) => r.fulfill({ json: { data: [] } }))
  await page.addInitScript(() => localStorage.setItem('autoPreview', 'off'))
  await page.goto('/')
  await page.locator('main[aria-busy=false]').waitFor()
})
test('Catalog tabs fill both rows and filter values stay visible including on small screens', async ({
  page,
}) => {
  await page.locator('.lang').click()
  await page.locator('.listLink').click()
  const drawer = page.locator('.partsStudio')
  await expect(drawer.getByLabel('Marque', { exact: true })).toHaveText('Toutes les marques')
  await page.evaluate(() => document.fonts.ready)
  for (const width of [1366, 641, 375, 320]) {
    await page.setViewportSize({ width, height: 812 })
    for (const row of ['.partsTabs', '.storeSwitch']) {
      const gap = await drawer.locator(row).evaluate((el) => {
        const buttons = Array.from(el.querySelectorAll('button'))
        return el.clientWidth - buttons.reduce((total, b) => total + b.offsetWidth, 0)
      })
      expect(Math.abs(gap)).toBeLessThan(12)
    }
    const clipped = await drawer
      .locator('.shopFilters .choice > span, .shopMeta .choice > span')
      .evaluateAll((labels) =>
        labels.filter((e) => !e.clientWidth || e.scrollWidth > e.clientWidth).map((e) => e.textContent),
      )
    expect(clipped, 'Filter labels at ' + width).toEqual([])
  }
  await pick(drawer.getByLabel('Catégorie', { exact: true }), '13')
  await pick(drawer.getByLabel('Marque', { exact: true }), '3M')
  await expect(drawer.getByLabel('Marque', { exact: true })).toHaveText('3M')
  await expect(drawer.locator('.productCard')).toHaveCount(18)
})
test('Catalog filters, favorites, totals, CSV, shopping list and photo render', async ({ page }) => {
  const drawer = page.locator('.partsStudio')
  await page.locator('.listLink').click()
  await expect(page.locator('.productCard')).toHaveCount(65)
  await pick(drawer.getByLabel('Filter diameter'), '18')
  await pick(drawer.getByLabel('Filter finish'), 'Matt Bronze')
  await expect(page.locator('.productCard')).toHaveCount(1)
  await drawer.getByRole('button', { name: 'Favorites', exact: true }).click()
  await expect(page.locator('.productCard')).toHaveCount(0)
  await drawer.getByRole('button', { name: 'Favorites', exact: true }).click()
  await drawer.getByLabel('Favorite Ultraleggera').click()
  await page.locator('.productCard').first().click()
  await expect(drawer.locator('.productArt img')).toBeVisible()
  await expect(drawer.getByRole('combobox', { name: 'Diameter', exact: true })).toHaveAttribute(
    'data-value',
    '18',
  )
  await drawer.getByLabel('Unit price').fill('201.25')
  await drawer.getByText('Add to list').click()
  await expect(drawer.locator('.budgetTotal')).toContainText('805')
  const download = page.waitForEvent('download')
  await drawer.getByText('CSV').click()
  expect(await readFile(await (await download).path(), 'utf8')).toContain('Ultraleggera')
  await page.keyboard.press('Escape')
  await page.locator('.save[aria-busy=false]').waitFor()
  await page.reload()
  await page.locator('main[aria-busy=false]').waitFor()
  await page.locator('.listLink').click()
  await drawer.getByText('Ultraleggera', { exact: false }).first().click()
  await drawer.getByText('Try on my car').click()
  await expect(page.locator('.chip')).toContainText('Ultraleggera')
  await page.locator('.generate .primary').click()
  await expect(page.locator('.instructions')).toContainText('Image 2: Wheels')
  await expect(page.locator('.instructions')).toContainText('18 inch')
  await expect(page.locator('.reviewPics img')).toHaveCount(2)
})
test('Vehicle suggestion requires confirmation before catalog matching', async ({ page }) => {
  let calls = 0
  await page.route('**/api/identify', (r) => {
    const data = r.request().postDataJSON()
    expect(data.image).toMatch(/^data:image\/jpeg/)
    expect(data.provider).toBe('openai')
    calls++
    return r.fulfill({
      json: { make: 'Volkswagen', model: 'Golf', generation: 'Mk8', trim: 'GTI', year: '2022' },
    })
  })
  await page.locator('.listLink').click()
  await page.locator('.profileLink').click()
  await page.locator('.carProfile').getByText('Connect AI').click()
  await page.locator('.providers').getByText('OpenAI', { exact: true }).click()
  await page.locator('input[type=password]').fill('test-only')
  await page.getByText('Use this connection').click()
  expect(calls).toBe(0)
  await page.getByText('Send & identify').click()
  await expect(page.getByLabel('Make', { exact: true })).toHaveValue('Volkswagen')
  await page.getByText('Confirm vehicle').click()
  await expect(page.locator('.profileLink')).toContainText('Golf Mk8 GTI')
  await pick(page.getByLabel('Brand', { exact: true }), 'Maxton Design')
  await expect(page.locator('[data-fit=listed]')).toHaveCount(1)
  await expect(page.locator('[data-fit=outside]')).toHaveCount(1)
  expect(calls).toBe(1)
  const searches: string[] = []
  await page.route('**/api/catalog', (r) => {
    searches.push(r.request().postDataJSON().q)
    return r.fulfill({ json: { results: [], more: false } })
  })
  await page.getByText('Online stores').click()
  await expect(page.locator('.storeScope')).toContainText('All vehicles')
  await expect.poll(() => searches).toEqual([''])
  await page.getByRole('button', { name: 'Search for Volkswagen Golf' }).click()
  await expect.poll(() => searches).toEqual(['', 'Volkswagen Golf'])
  await expect(page.locator('.storeScope')).toContainText('Fitment is unverified')
  await page.getByRole('button', { name: 'All products' }).click()
  await expect.poll(() => searches).toEqual(['', 'Volkswagen Golf', ''])
})
test('Mobile URL import and manual fallback keep photos, prices and links independent of AI', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.locator('aside button').nth(7).click()
  await page.getByRole('button', { name: 'Import link', exact: true }).click()
  const drawer = page.locator('.partsStudio')
  await drawer
    .getByLabel('Product URL')
    .fill('https://www.ozracing.com/alloy-wheels/oz-racing/sport/ultraleggera')
  await drawer.getByText('Import link', { exact: true }).click()
  await expect(drawer.getByLabel('Product name')).toHaveValue('Ultraleggera')
  await drawer.getByText('Add to list').click()
  await expect(drawer.locator('.budgetTotal')).toContainText('1 unpriced')
  await page.locator('.partsTabs').getByText('Import').click()
  await drawer.getByLabel('Product URL').fill('https://example.org/kit')
  await drawer.getByText('Import link', { exact: true }).click()
  await expect(drawer.getByRole('alert')).toContainText('link is kept')
  await drawer.getByLabel('Product name').fill('Roof spoiler')
  await drawer.locator('input[type=file]').setInputFiles('apps/web/public/silver.webp')
  await expect(drawer.locator('.productArt img')).toBeVisible()
  await pick(drawer.getByRole('combobox', { name: 'Location', exact: true }), '4')
  await drawer.getByLabel('Unit price').fill('240')
  await drawer.getByText('Add to list').click()
  await expect(drawer.locator('.budgetTotal')).toContainText('240')
  await expect(drawer.locator('.budgetLine')).toHaveCount(2)
  expect(await drawer.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1)
  await page.keyboard.press('Escape')
  await page.locator('.export').click()
  const archive = page.waitForEvent('download')
  await page.getByText('Save project file').click()
  const buffer = await readFile(await (await archive).path())
  await page.keyboard.press('Escape')
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: 'x.opencarmods', mimeType: 'application/zip', buffer })
  await page.locator('main[aria-busy=false]').waitFor()
  await page.locator('.listLink').click()
  await expect(page.locator('.budgetLine')).toHaveCount(2)
})
test('Wrap swatches and community packs provide text references without uploading extra photos', async ({
  page,
}) => {
  await page.locator('.listLink').click()
  await page.getByText('2080 Hot Rod Red').click()
  await page.getByText('Try on my car').click()
  await page.locator('.listLink').click()
  await page.locator('.partsTabs').getByText('Import').click()
  await page.getByText('Community catalogs').click()
  await page.locator('input[accept=".json"]').setInputFiles({
    name: 'parts.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        format: 'opencarmods.parts.v1',
        products: [{ id: 'my-wing', name: 'Touring wing', brand: 'Test', target: 4 }],
      }),
    ),
  })
  await page.getByText('Touring wing').click()
  await page.getByText('Try on my car').click()
  await page.locator('.generate .primary').click()
  await expect(page.locator('.instructions')).toContainText('Hot Rod Red')
  await expect(page.locator('.instructions')).toContainText('Touring wing')
  await expect(page.locator('.reviewPics img')).toHaveCount(1)
  await page.route('**/api/edit', (route) => route.fulfill({ json: { image: '/wheels.webp' } }))
  await page.locator('.modal .primary').click()
  await page.locator('.providers').getByText('OpenAI', { exact: true }).click()
  await page.locator('input[type=password]').fill('test-only')
  await page.getByText('Use this connection').click()
  await page.locator('.autoPreview input').uncheck()
  await page.getByText('Send & generate').click()
  await expect(page.locator('.chip')).toHaveCount(0)
  await page.locator('.listLink').click()
  await page.locator('.partsTabs').getByText('Shopping list').click()
  await expect(page.locator('.buildSuggestions button')).toHaveCount(2)
  await page.locator('.buildSuggestions button').first().click()
  await page.getByText('Add to list').click()
  await expect(page.locator('.budgetLine')).toHaveCount(1)
})
test('Online stores search and apply the actual product image without a key', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const requests: any[] = []
  await page.route('**/api/catalog', (route) => {
    const query = route.request().postDataJSON()
    requests.push(query)
    return route.fulfill({
      json: {
        results: [
          {
            item: { id: 'woo-rota-1583', name: 'Sprint', brand: 'ROTA', target: 1, quantity: 4 },
            thumbnail: '/wheels.webp',
            image: '/wheels.webp',
          },
        ],
        more: false,
      },
    })
  })
  await page.locator('.listLink').click()
  const drawer = page.locator('.partsStudio')
  await drawer.getByText('Online stores').click()
  await expect(drawer.locator('.productCard')).toHaveCount(1)
  for (const width of [1366, 375]) {
    await page.setViewportSize({ width, height: 812 })
    const rects = await drawer.locator('.storeQuery > :is(button,input)').evaluateAll((els) =>
      els.map((el) => {
        const { offsetHeight: height, offsetTop: top } = el as HTMLElement
        return { height, top }
      }),
    )
    expect(rects.map((r) => r.height)).toEqual([40, 40, 40])
    const search = await drawer.locator('.storeQuery button.primary').boundingBox()
    expect(search!.width).toBe(search!.height)
    expect(rects[1].top).toBe(rects[2].top)
    if (width > 600) expect(rects[0].top).toBe(rects[1].top)
  }
  await pick(drawer.getByLabel('Store', { exact: true }), 'rota')
  await drawer.getByLabel('Search store').fill('Sprint')
  await drawer.getByRole('button', { name: 'Search', exact: true }).click()
  await expect.poll(() => requests.length).toBe(3)
  expect(requests[2]).toEqual({ store: 'rota', q: 'Sprint', page: 1 })
  expect(await drawer.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(3)
  await drawer.locator('.productCard').click()
  await expect(drawer.locator('.productEditor .productArt img')).toHaveAttribute('src', /^data:image/)
  await drawer.getByText('Try on my car').click()
  await expect(page.locator('.chip')).toContainText('Sprint')
})
test('Paste and drop part photos into the active import panel', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium')
  await page.locator('.listLink').click()
  const drawer = page.locator('.partsStudio')
  await drawer.locator('.partsTabs').getByText('Import', { exact: true }).click()
  for (const paste of [true, false]) {
    await drawer.evaluate(async (el, paste) => {
      const dt = new DataTransfer()
      dt.items.add(
        new File([await (await fetch('/silver.webp')).blob()], 'rim.webp', { type: 'image/webp' }),
      )
      const opts = { bubbles: true, cancelable: true }
      el.dispatchEvent(
        paste
          ? new ClipboardEvent('paste', { ...opts, clipboardData: dt })
          : new DragEvent('drop', { ...opts, dataTransfer: dt }),
      )
    }, paste)
    await expect(drawer.locator('.productEditor .productArt img')).toHaveAttribute('src', /^data:image/)
    await drawer.locator('.prev').click()
  }
})
