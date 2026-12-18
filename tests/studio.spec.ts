import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
test.use({ serviceWorkers: 'block' })
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('.picture img').first()).toBeVisible()
  await expect(page.locator('.strip .chosen')).toHaveText('Lava Orange')
})
async function connect(page: Page, review = false) {
  await page.route('https://openrouter.ai/**', (route) => route.fulfill({ json: { data: [] } }))
  await page.locator(review ? '.modal .primary' : '.connect').click()
  await page.getByText('OpenAI', { exact: true }).click()
  await page.locator('input[type=password]').fill('test-only')
  await page.getByText('Use this connection').click()
}
test('Generate, save, reopen, compare and export', async ({ page }) => {
  await page.route('**/api/edit', (route) => route.fulfill({ json: { image: '/wheels.webp' } }))
  await connect(page)
  await page.getByTitle('Emerald Green', { exact: true }).click()
  await page.locator('.generate .primary').click()
  await page.getByText('Send & generate').click()
  await expect(page.locator('.strip .chosen')).toHaveText('Emerald Green')
  await expect(page.locator('.generate .primary')).toBeDisabled()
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
test('Mobile build combines independent settings in one confirmed render', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const requests: string[] = []
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/edit', async (route) => {
    requests.push(route.request().postDataJSON().prompt)
    await gate
    await route.fulfill({ json: { image: '/wheels.webp' } })
  })
  const review = page.locator('.generate .primary')
  await expect(review).toBeDisabled()
  const tools = page.locator('aside button[aria-pressed]')
  await expect(tools).toHaveCount(8)
  for (let i = 7; i >= 0; i--) {
    await tools.nth(i).click()
    await expect(page.locator('.inspector h2')).toBeVisible()
    await expect(page.locator('textarea')).toHaveCount(0)
    await expect(review).toBeDisabled()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  }
  await page.getByTitle('Emerald Green', { exact: true }).click()
  await expect(page.locator('.statusLine')).toContainText('Connect')
  await page.locator('.finishes button').nth(2).click()
  await tools.nth(2).click()
  await page.getByText('Multi-spoke', { exact: true }).click()
  await page.getByTitle('GT Silver').click()
  await page.locator('.form input[type=range]').fill('21')
  await tools.nth(4).click()
  await page.getByText('Lowered', { exact: true }).click()
  await page.locator('.form input[type=range]').first().fill('45')
  await tools.nth(3).click()
  await page.getByText('Rear wing', { exact: true }).click()
  await page.getByTitle('Remove Body kit', { exact: true }).click()
  await tools.first().click()
  await expect(page.getByTitle('Emerald Green', { exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.chip')).toHaveCount(3)
  await page.getByText('Add details', { exact: true }).click()
  const details = page.getByLabel('Optional details')
  await details.fill('Keep mirrors black')
  await page.locator('.refinements').getByText('Done').click()
  await page.getByText('Edit details', { exact: true }).click()
  await details.fill('Keep the roof black')
  await page.locator('.refinements').getByText('Done').click()
  await expect(page.locator('.picture img').first()).toHaveAttribute('src', '/gt3.webp')
  await review.click()
  await expect(page.locator('.connectionNotice')).toBeVisible()
  await expect(page.locator('.reviewDetails')).toContainText('Keep the roof black')
  await connect(page, true)
  await expect(page.locator('.reviewList .row')).toHaveCount(3)
  await expect(page.locator('textarea, svg[class*="sparkle"]')).toHaveCount(0)
  expect(requests).toHaveLength(0)
  await page.getByText('Send & generate').evaluate((el) => {
    ;(el as HTMLElement).click()
    ;(el as HTMLElement).click()
  })
  await expect(page.locator('.waiting')).toBeVisible()
  await expect.poll(() => requests.length).toBe(1)
  release()
  await expect(page.locator('.strip .chosen')).toHaveText('3 changes')
  expect(requests).toHaveLength(1)
  for (const term of ['#19805D', 'Matte', 'Multi-spoke', '21 inch', '#ADB2B8', 'Lowered', '45 mm'])
    expect(requests[0]).toContain(term)
  expect(requests[0]).not.toContain('Rear wing')
  expect(requests[0]).toContain('Keep the roof black')
  expect(requests[0]).not.toContain('Keep mirrors black')
  await expect(page.locator('.modes [aria-pressed=true]')).toHaveText('AI render')
  await page.locator('.modes').getByText('Original').click()
  await expect(page.locator('.picture img').first()).toHaveAttribute('src', '/gt3.webp')
  await page.locator('.modes').getByText('AI render').click()
  expect(requests).toHaveLength(1)
  await expect(page.locator('.chip')).toHaveCount(0)
  await page.locator('.lang').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(review).toHaveText('Vérifier les choix')
})
test('Part locations survive reload, errors without automatic retries', async ({ page }) => {
  await page.locator('aside button').nth(7).click()
  await page.locator('input[type=file]').nth(1).setInputFiles('apps/web/public/silver.webp')
  await page.getByLabel('Location 1').selectOption({ label: 'Spoiler' })
  await expect(page.locator('.chip')).toContainText('Spoiler')
  await expect(page.locator('.save')).toHaveAttribute('aria-busy', 'false')
  await page.reload()
  await expect(page.locator('.chip')).toContainText('Spoiler')
  await connect(page)
  let calls = 0
  await page.route('**/api/edit', async (route) => {
    const body = route.request().postDataJSON()
    expect(body.prompt).toContain('Image 2: Spoiler')
    expect(body.images).toHaveLength(2)
    if (++calls === 1) await route.fulfill({ status: 429 })
    else await route.abort()
  })
  await page.locator('.generate .primary').click()
  const send = page.getByText('Send & generate')
  await send.click()
  await expect(page.getByText('Rate limit reached')).toBeVisible()
  await expect(send).toBeEnabled()
  await page.keyboard.press('Escape')
  expect(calls).toBe(1)
  await expect(page.locator('.chip')).toHaveCount(1)
  await page.getByText('Clear all', { exact: true }).click()
  await expect(page.locator('.generate .primary')).toBeDisabled()
})
test('Cancel a render and preserve the selection without retrying', async ({ page }) => {
  let calls = 0
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/edit', async (route) => {
    calls++
    await gate
    await route.fulfill({ json: { image: '/wheels.webp' } }).catch(() => {})
  })
  await connect(page)
  await page.getByTitle('GT Silver').click()
  await page.locator('.generate .primary').click()
  await page.getByText('Send & generate').click()
  await expect.poll(() => calls).toBe(1)
  await page.getByText('Cancel', { exact: true }).click()
  await expect(page.getByText('Send & generate')).toBeEnabled()
  release()
  await page.keyboard.press('Escape')
  await expect(page.locator('.chip')).toContainText('GT Silver')
  await expect(page.locator('.strip .chosen')).toHaveText('Lava Orange')
  expect(calls).toBe(1)
})
test('An empty mask blocks a useless render', async ({ page }) => {
  await page.getByTitle('GT Silver').click()
  await page.getByText('Mask', { exact: true }).click()
  await page.getByTitle('Erase', { exact: true }).click()
  await page.locator('.picture canvas').click()
  await page.getByTitle('OK', { exact: true }).click()
  await page.locator('.generate .primary').click()
  await expect(page.getByText(/Empty mask/)).toBeVisible()
  await expect(page.locator('.review')).toHaveCount(0)
  await expect(page.locator('.chip')).toContainText('GT Silver')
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
  await expect(active).toHaveCount(0)
  await page.getByText('Gloss', { exact: true }).click()
  await page.locator('.more').click()
  await expect(page.locator('.finishes button')).toHaveCount(6)
  await expect(active).toHaveText('Gloss')
  await page.getByText('Pearl', { exact: true }).click()
  await page.locator('.more').click()
  await expect(active).toHaveText('Pearl')
})

test('Quick preview requires consent, reuses results and preserves the final source', async ({
  page,
}) => {
  const requests: { prompt: string; quick?: boolean; images: string[] }[] = []
  await page.route('**/api/edit', (route) => {
    requests.push(route.request().postDataJSON())
    return route.fulfill({ json: { image: '/wheels.webp' } })
  })
  await page.getByTitle('Emerald Green', { exact: true }).click()
  const preview = page.locator('.modes').getByText('AI preview')
  await preview.click()
  await expect(page.locator('.connectionNotice')).toBeVisible()
  await connect(page, true)
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  expect(requests).toHaveLength(0)
  await page.getByText('Generate preview', { exact: true }).click()
  await expect(page.getByText('Keep preview')).toBeVisible()
  expect(requests[0].quick).toBe(true)
  await expect(page.locator('.picture img').first()).toHaveAttribute('src', /^data:image\/jpeg/)
  await page.locator('.modes').getByText('Original').click()
  await expect(page.locator('.picture img').first()).toHaveAttribute('src', '/gt3.webp')
  await preview.click()
  await page.getByTitle('Guards Red', { exact: true }).click()
  await expect(page.getByText('Keep preview')).toHaveCount(0)
  await page.getByTitle('Emerald Green', { exact: true }).click()
  await expect(page.getByText('Keep preview')).toBeVisible()
  await page.locator('.modes').getByText('Final render').click()
  await expect(page.locator('.reviewPics img')).toHaveAttribute('src', '/gt3.webp')
  expect(requests).toHaveLength(1)
  await page.getByText('Send & generate').click()
  await expect(page.locator('.strip .chosen')).toHaveText('Emerald Green')
  expect(requests).toHaveLength(2)
  expect(requests[1].quick).toBeUndefined()
  expect(requests[1].prompt).toEqual(requests[0].prompt)
  expect(requests[1].images[0].length).toBeGreaterThan(requests[0].images[0].length)
})
test('Auto preview groups changes, ignores stale results and stops on keep', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  let release!: () => void
  const gate = new Promise<void>((r) => {
    release = r
  })
  const requests: string[] = []
  await page.route('**/api/edit', async (route) => {
    requests.push(route.request().postDataJSON().prompt)
    await gate
    await route.fulfill({ json: { image: '/wheels.webp' } })
  })
  await connect(page)
  await page.getByTitle('Guards Red', { exact: true }).click()
  await page.locator('.modes').getByText('AI preview').click()
  await page.getByRole('checkbox').check()
  await page.getByText('Start auto preview').click()
  await expect.poll(() => requests.length).toBe(1)
  await expect(page.locator('.generate .primary')).toBeDisabled()
  await page.getByTitle('Emerald Green', { exact: true }).click()
  await page.getByText('Add details').click()
  await page.getByLabel('Optional details').fill('Black roof')
  release()
  await page.waitForTimeout(1450)
  await expect(page.getByText('Keep preview')).toHaveCount(0)
  expect(requests).toHaveLength(1)
  await page.locator('.refinements').getByText('Done').click()
  await page.locator('.finishes button').nth(1).click()
  await page.locator('.finishes button').nth(2).click()
  await page.getByText('Keep preview').click()
  await expect(page.locator('.strip .chosen')).toContainText('Preview')
  expect(requests).toHaveLength(2)
  expect(requests[1]).toContain('Black roof')
  expect(requests[1]).toContain('Matte')
  await page.getByTitle('Guards Red', { exact: true }).click()
  await page.waitForTimeout(1450)
  expect(requests).toHaveLength(2)
})
test('Auto preview stops on provider error without retries', async ({ page }) => {
  let calls = 0
  await page.route('**/api/edit', (route) => {
    calls++
    return route.fulfill({ status: 429 })
  })
  await connect(page)
  await page.getByTitle('Guards Red', { exact: true }).click()
  await page.locator('.modes').getByText('AI preview').click()
  await page.getByRole('checkbox').check()
  await page.getByText('Start auto preview').click()
  await expect(page.getByText(/Preview failed/)).toBeVisible()
  await page.getByTitle('Emerald Green', { exact: true }).click()
  await page.waitForTimeout(1500)
  expect(calls).toBe(1)
  await expect(page.locator('.generate .primary')).toBeEnabled()
})
test('Import, body changes and clearing a draft with details', async ({ page }) => {
  await page.locator('input[type=file]').first().setInputFiles('apps/web/public/silver.webp')
  await expect(page.locator('.title span')).toHaveText('silver')
  await page.locator('aside button').nth(3).click()
  await page.getByText('Rear wing', { exact: true }).click()
  await expect(page.locator('.statusLine')).toContainText('Connect')
  await page.getByText('Add details').click()
  await page.getByLabel('Optional details').fill('Small wing')
  await page.locator('.save[aria-busy=false]').waitFor()
  await page.reload()
  await page.getByText('Edit details').click()
  await expect(page.getByLabel('Optional details')).toHaveValue('Small wing')
  await page.getByText('Clear all', { exact: true }).click()
  await expect(page.locator('.refinements')).toHaveCount(0)
  await page.getByTitle('Guards Red', { exact: true }).click()

  await page.locator('.generate .primary').click()
  await expect(page.locator('.instructions')).not.toContainText('Small wing')
})
test('Cancel an auto preview and ignore late results', async ({ page }) => {
  let calls = 0
  let release!: () => void
  const gate = new Promise<void>((r) => {
    release = r
  })
  await page.route('**/api/edit', async (route) => {
    calls++
    await gate
    await route.fulfill({ json: { image: '/wheels.webp' } }).catch(() => {})
  })
  await connect(page)
  await page.getByTitle('Guards Red', { exact: true }).click()
  await page.locator('.modes').getByText('AI preview').click()
  await page.getByRole('checkbox').check()
  await page.getByText('Start auto preview').click()
  await expect.poll(() => calls).toBe(1)
  await page.locator('.previewState').getByText('Cancel').click()
  release()
  await page.getByTitle('Emerald Green', { exact: true }).click()
  await page.waitForTimeout(1450)
  expect(calls).toBe(1)
  await expect(page.locator('.previewState')).toHaveCount(0)
  await expect(page.locator('.picture img').first()).toHaveAttribute('src', '/gt3.webp')
})
test('Model picker stays usable offline and sends the selected model', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.route('https://openrouter.ai/**', (route) => route.abort())
  await page.route('**/api/providers', (route) => route.fulfill({ json: { custom: 'private-editor' } }))
  const calls: string[] = []
  await page.route('**/api/edit', (route) => {
    calls.push(route.request().postDataJSON().model)
    return route.fulfill({ json: { image: '/wheels.webp' } })
  })
  await page.locator('.connect').click()
  const picker = page.getByRole('combobox', { name: 'Model', exact: true })
  const providers = page.locator('.providers')
  await expect(page.getByText(/Built-in list/)).toBeVisible()
  await expect(picker.locator('option')).not.toHaveCount(0)
  await expect(page.locator('.settings input:not([type=password])')).toHaveCount(0)
  await providers.getByText('Custom API').click()
  await expect(picker).toHaveValue('private-editor')
  await providers.getByText('Claude').click()
  await picker.selectOption('claude-haiku-5-5')
  await providers.getByText('Google Gemini').click()
  await picker.selectOption('gemini-3-pro-image')
  await expect(page.locator('#modelNote')).toContainText('Previews use')
  await providers.getByText('OpenAI').click()
  await picker.selectOption('gpt-image-2.6-flare')
  await page.locator('input[type=password]').fill('test-only')
  await page.getByText('Use this connection').click()
  await expect(page.locator('.connect')).toContainText('GPT Image 2.6 Flare')
  await page.locator('.connect').click()
  await expect(picker).toHaveValue('gpt-image-2.6-flare')
  await page.getByText('Use this connection').click()
  await page.getByTitle('Emerald Green', { exact: true }).click()
  await page.locator('.generate .primary').click()
  await page.getByText('Send & generate').click()
  await expect(page.locator('.strip .chosen')).toHaveText('Emerald Green')
  expect(calls).toEqual(['gpt-image-2.6-flare'])
})
test('OpenRouter model survives the authorization redirect', async ({ page }) => {
  await page.route('https://openrouter.ai/**', (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === '/auth')
      return route.fulfill({
        // WebKit cannot fulfill a synthetic 302. Navigate back from the mocked consent page.
        contentType: 'text/html',
        body: `<script>location.replace(${JSON.stringify(url.searchParams.get('callback_url') + '?code=mock-code')})</script>`,
      })
    if (url.pathname.endsWith('/auth/keys')) return route.fulfill({ json: { key: 'mock-token' } })
    const model = {
      architecture: { input_modalities: ['image', 'text'] },
      supported_parameters: { input_references: { max: 4 } },
    }
    return route.fulfill({
      json: {
        data: [
          { ...model, id: 'google/gemini-nano-banana-3', name: 'Nano Banana 3' },
          { ...model, id: 'demo/editor', name: 'Test editor' },
          { ...model, id: 'demo/reference', name: 'Not an editor', input_image_role: 'reference' },
        ],
      },
    })
  })
  await page.locator('.connect').click()
  const picker = page.getByRole('combobox', { name: 'Model', exact: true })
  await expect(picker.locator('option')).toHaveCount(2)
  await picker.selectOption('demo/editor')
  await page.getByText('Continue with OpenRouter').click()
  await expect(page.locator('.connect')).toContainText('Test editor', { timeout: 10000 })
  await page.locator('.connect').click()
  await expect(picker).toHaveValue('demo/editor')
})
