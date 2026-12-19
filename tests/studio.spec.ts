import { pick, createLocalProject } from './pick'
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
test('Hovering the top edge of Open a saved project keeps the import dialog still', async ({ page }) => {
  await page.locator('.bar .upload').click()
  const archive = page.locator('.openArchive')
  await archive.waitFor()
  const geometry = () =>
    page
      .locator('.modal.importPhoto, .openArchive')
      .evaluateAll((nodes) => nodes.map((node) => [node.getBoundingClientRect().top, node.clientHeight]))
  // A slow first frame can look stable while the dialog is still scaling in.
  await page.locator('.modal.importPhoto').evaluate(async (dialog) => {
    await document.fonts.ready
    await Promise.all(dialog.getAnimations().map((animation) => animation.finished))
  })
  await archive.hover({ trial: true })
  await page.mouse.move(0, 0)
  const box = (await archive.boundingBox())!
  const before = await geometry()
  await page.mouse.move(box.x + 32, box.y + 2)
  for (let frame = 0; frame < 5; frame++) {
    await page.evaluate(() => new Promise(requestAnimationFrame))
    expect(await geometry()).toEqual(before)
  }
  await expect(page.locator('.openArchive:hover')).toBeVisible()
})
test('Generate, save, reopen, compare and export', async ({ page }) => {
  await page.locator('.autoToggle').click()
  await expect(page.locator('.autoToggle')).toHaveAttribute('aria-checked', 'false')
  await page.route('**/api/edit', (route) => route.fulfill({ json: { image: '/wheels.webp' } }))
  await connect(page)
  await page.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await page.locator('.generate .primary').click()
  await expect(page.locator('.strip .chosen')).toHaveText('Emerald Green')
  await expect(page.locator('.generate .primary')).toBeDisabled()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.locator('.car').first()).toBeVisible()
  await page.reload()
  await expect(page.locator('.strip .chosen')).toHaveText('Emerald Green')
  await page.locator('.appliedSummary').click()
  await expect(page.locator('.versionData')).toContainText('Emerald Green')
  await expect(page.locator('.versionTools')).toContainText('Rebuild from original')
  await page.keyboard.press('Escape')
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
  await page.getByText('Client presentation · Before & after').click()
  await page.getByLabel('Workshop name (optional)').fill('Studio 42')
  await page.getByLabel('Website or phone').fill('example.org')
  await page.locator('.shopTools input').setInputFiles('apps/web/public/icon-512.png')
  await expect(page.getByText('Remove logo')).toBeVisible()
  await expect(page.locator('.sheetSample')).toBeVisible()
  const client = page.waitForEvent('download')
  await page.getByText('Download client sheet', { exact: false }).click()
  const sheet = await client
  expect(sheet.suggestedFilename()).toMatch(/^client-\d+\.png$/)
  expect((await readFile(await sheet.path())).readUInt32BE(16)).toBe(1400)
  const saved = page.waitForEvent('download')
  await page.getByText('Save project file').click()
  const path = await (await saved).path()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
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
  await page.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await expect(page.locator('.statusLine')).toContainText('Connect')
  await page.locator('.finishes button').nth(2).click()
  await tools.nth(2).click()
  await page.getByText('Multi-spoke', { exact: true }).click()
  await page.getByRole('button', { name: 'GT Silver', exact: true }).click()
  await page.locator('.form input[type=range]').fill('21')
  await tools.nth(4).click()
  await page.getByText('Lowered', { exact: true }).click()
  await page.locator('.form input[type=range]').first().fill('45')
  await tools.nth(3).click()
  await page.getByText('Rear wing', { exact: true }).click()
  await page.getByRole('button', { name: 'Remove Body kit', exact: true }).click()
  await tools.first().click()
  await expect(page.getByRole('button', { name: 'Emerald Green', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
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
  await page.locator('.autoPreview input').uncheck()
  await page.getByText('Send & generate').evaluate((el) => {
    ;(el as HTMLElement).click()
    ;(el as HTMLElement).click()
  })
  await expect(page.locator('.modal')).toHaveCount(0)
  await expect(page.locator('.stage .previewState')).toBeVisible()
  await expect.poll(() => requests.length).toBe(1)
  release()
  await expect(page.locator('.strip .chosen')).toHaveText('3 changes')
  expect(requests).toHaveLength(1)
  for (const term of ['#19805D', 'Matte', 'Multi-spoke', '21 inch', '#ADB2B8', 'Lowered', '45 mm'])
    expect(requests[0]).toContain(term)
  expect(requests[0]).not.toContain('Rear wing')
  expect(requests[0]).toContain('Keep the roof black')
  expect(requests[0]).not.toContain('Keep mirrors black')
  await expect(page.locator('.modes')).toHaveCount(0)
  await page.locator('.strip button').first().click()
  await expect(page.locator('.picture img').first()).toHaveAttribute('src', '/silver.webp')
  await page.getByRole('button', { name: 'Version 4 · 3 changes' }).click()
  expect(requests).toHaveLength(1)
  await expect(page.locator('.chip')).toHaveCount(0)
  await page.locator('.lang').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(review).toHaveText('Générer maintenant')
})
test('Part locations survive reload, errors without automatic retries', async ({ page }) => {
  await page.locator('.autoToggle').click()
  await expect(page.locator('.autoToggle')).toHaveAttribute('aria-checked', 'false')
  await page.locator('aside button').nth(7).click()
  await page.locator('input[type=file]').nth(1).setInputFiles('apps/web/public/silver.webp')
  await page.getByLabel('Location 1').click()
  await page.getByRole('option', { name: 'Spoiler' }).click()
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
  await page.locator('.inspectRender').click()
  await expect(page.locator('.autoPreview input')).not.toBeChecked()
  const send = page.getByText('Send & generate')
  await send.click()
  await expect(page.getByText('Rate limit reached')).toBeVisible()
  await expect(page.locator('.generate .primary')).toBeEnabled()
  await expect(page.locator('.modal')).toHaveCount(0)
  await page.keyboard.press('Escape')
  expect(calls).toBe(1)
  await expect(page.locator('.chip')).toHaveCount(1)
  await page.getByText('Clear all', { exact: true }).click()
  await expect(page.locator('.generate .primary')).toBeDisabled()
})
test('Cancel a render and preserve the selection without retrying', async ({ page }) => {
  await page.locator('.autoToggle').click()
  await expect(page.locator('.autoToggle')).toHaveAttribute('aria-checked', 'false')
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
  await page.getByRole('button', { name: 'GT Silver', exact: true }).click()
  await page.locator('.generate .primary').click()
  await expect(page.locator('.modal')).toHaveCount(0)
  await expect(page.locator('.stage .previewState')).toBeVisible()
  await expect.poll(() => calls).toBe(1)
  await page.getByText('Cancel', { exact: true }).click()
  await expect(page.locator('.generate .primary')).toBeEnabled()
  await expect(page.locator('.modal')).toHaveCount(0)
  release()
  await page.keyboard.press('Escape')
  await expect(page.locator('.chip')).toContainText('GT Silver')
  await expect(page.locator('.strip .chosen')).toHaveText('Lava Orange')
  expect(calls).toBe(1)
})
test('An empty mask blocks a useless render', async ({ page }) => {
  await page.getByText('Edit area', { exact: true }).click()
  await page.getByRole('button', { name: 'GT Silver', exact: true }).click()
  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await page.getByRole('button', { name: 'Erase', exact: true }).click()
  await page.locator('.picture canvas').click()
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await page.locator('.generate .primary').click()
  await expect(page.getByText(/Empty selection/)).toBeVisible()
  await expect(page.locator('.review')).toHaveCount(0)
  await expect(page.locator('.chip')).toContainText('GT Silver')
})
test('Upload, brush, redact and preserve source', async ({ page }) => {
  await page.locator('.bar .upload').click()
  await page.locator('input[type=file]').first().setInputFiles('apps/web/public/silver.webp')
  await createLocalProject(page)
  await expect(page.locator('.title span')).toHaveText('silver')
  await page.getByText('Edit area', { exact: true }).click()
  await page.locator('.picture canvas').click()
  await page.getByText('Redact…', { exact: true }).click()
  await page.getByText('Back to selection').click()
  await expect(page.locator('.picture canvas')).toBeVisible()
  await page.getByText('Redact…', { exact: true }).click()
  await page.getByText('Create private copy').click()
  await expect(page.locator('.strip .chosen')).toHaveText('Redacted')
  await page.getByText('Edit before redaction').click()
  await expect(page.locator('.stage.painting')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Erase', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await page.locator('.strip').getByText('Redacted').click()
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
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

test('Full-quality render requires consent, reuses results and saves without another request', async ({
  page,
}) => {
  const requests: { prompt: string; quick?: boolean; images: string[] }[] = []
  await page.route('**/api/edit', (route) => {
    requests.push(route.request().postDataJSON())
    return route.fulfill({ json: { image: '/wheels.webp' } })
  })
  await page.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  const preview = page.locator('.strip .draftTile')
  await page.locator('.generate .primary').click()
  await expect(page.locator('.connectionNotice')).toBeVisible()
  await connect(page, true)
  await expect(page.getByRole('checkbox')).toBeChecked()
  expect(requests).toHaveLength(0)
  await page.getByText('Start auto render', { exact: true }).click()
  await expect(page.getByText('Save version', { exact: true })).toBeVisible({ timeout: 15000 })
  expect(requests[0].quick).toBeUndefined()
  expect(requests[0]).toMatchObject({ progress: true, model: 'gpt-image-2.6-sunburst' })
  await expect(page.locator('.picture img').first()).toHaveAttribute('src', /^data:image\/(png|jpeg)/)
  await page.locator('.strip button').first().click()
  await expect(page.locator('.picture img').first()).toHaveAttribute('src', '/silver.webp')
  await preview.click()
  await page.getByRole('button', { name: 'Guards Red', exact: true }).click()
  await expect(page.getByText('Save version', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await expect(page.getByText('Save version', { exact: true })).toBeVisible({ timeout: 15000 })
  await page.locator('.bar .export').click()
  const photo = page.locator('.exportPhoto img')
  await expect(photo).toBeVisible()
  const firstUrl = await photo.getAttribute('src')
  await page.getByRole('switch', { name: 'Before / after split' }).click()
  await expect(photo).not.toHaveAttribute('src', firstUrl!)
  await expect(photo).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByText('Save version', { exact: true }).click()
  await expect(page.locator('.strip .chosen')).toHaveText('Emerald Green')
  expect(requests).toHaveLength(1)
})
test('Switching views restores each unsaved render without flashing its base photo', async ({
  page,
}) => {
  test.skip(page.context().browser()?.browserType().name() !== 'chromium')
  let calls = 0
  await page.route('**/api/edit', (r) =>
    r.fulfill({
      json: { image: ['/demo/three-quarter-before.jpg', '/demo/front-before.jpg'][calls++] },
    }),
  )
  await page.goto('/?demo=m4')
  await page.locator('.stage.comparing .compareView').click()
  await connect(page)
  const save = page.getByText('Save version', { exact: true })
  const photo = page.locator('.picture img').first()
  const images = []
  for (const color of ['Emerald Green', 'Guards Red']) {
    if (images.length) await page.getByLabel('Next view', { exact: true }).click()
    await page.getByRole('button', { name: color, exact: true }).click()
    await expect(save).toBeVisible({ timeout: 15000 })
    images.push(await photo.getAttribute('src'))
  }
  expect(images[0] !== images[1]).toBe(true)
  for (const index of [0, 1, 0]) {
    await page.getByLabel(index ? 'Next view' : 'Previous view', { exact: true }).click()
    // Check immediately. Waiting for the mask to be recomputed would hide the flash.
    expect(await save.isVisible()).toBe(true)
    expect((await photo.getAttribute('src')) === images[index]).toBe(true)
  }
  expect(calls).toBe(2)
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
  await page.getByRole('button', { name: 'Guards Red', exact: true }).click()
  await expect(page.locator('.generate .primary')).toHaveText(/Preparing|Finding|Rendering/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => requests.length).toBe(1)
  await expect(page.locator('.generate .primary')).toBeDisabled()
  await page.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await page.getByText('Add details').click()
  await page.getByLabel('Optional details').fill('Black roof')
  release()
  await page.waitForTimeout(1450)
  await expect(page.getByText('Save version', { exact: true })).toHaveCount(0)
  expect(requests).toHaveLength(1)
  await page.locator('.refinements').getByText('Done').click()
  await page.locator('.finishes button').nth(1).click()
  await page.locator('.finishes button').nth(2).click()
  await page.getByText('Save version', { exact: true }).click()
  await expect(page.locator('.strip .chosen')).toContainText('Emerald Green')
  expect(requests).toHaveLength(2)
  expect(requests[1]).toContain('Black roof')
  expect(requests[1]).toContain('Matte')
  await page.locator('.autoToggle').click()
  await page.getByRole('button', { name: 'Guards Red', exact: true }).click()
  await page.waitForTimeout(1450)
  expect(requests).toHaveLength(2)
})
test('Preview preference and navigation do not trigger duplicate renders', async ({ page }) => {
  let calls = 0
  await page.route('**/api/edit', (route) => {
    calls++
    return route.fulfill({ json: { image: '/wheels.webp' } })
  })
  await connect(page)
  const auto = page.locator('.autoToggle')
  await expect(auto).toHaveAttribute('aria-checked', 'true')
  await auto.click()
  await page.getByRole('button', { name: 'Guards Red', exact: true }).click()
  const preview = page.locator('.strip .draftTile')
  const box = page.getByRole('checkbox')
  await page.locator('.save[aria-busy=false]').waitFor()
  await page.reload()
  await page.locator('.inspectRender').click()
  await expect(box).not.toBeChecked()
  expect(calls).toBe(0)
  await box.check()
  await page.getByText('Start auto render').click()
  const keep = page.getByText('Save version', { exact: true })
  await expect(keep).toBeVisible()
  for (const opener of [
    '.openStyles',
    '.openViews',
    '.studioActions button[aria-label=Garage]',
    '.studioActions button:last-child',
  ]) {
    await page.locator(opener).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.previewState')).toContainText('Auto on')
    await expect(preview).toHaveAttribute('aria-pressed', 'true')
  }
  const held = await page.locator('.picture img').first().getAttribute('src')
  await page.locator('aside button').nth(3).click()
  await page.getByText('Rear wing', { exact: true }).click()
  await expect(page.locator('.picture img').first()).toHaveAttribute('src', held!)
  await expect(preview).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => calls).toBe(2)
  await expect(keep).toBeVisible()
  await page.locator('aside button').first().click()
  await page.locator('.strip button').first().click()
  await preview.click()
  await page.waitForTimeout(1400)
  expect(calls).toBe(2)
})
test('Auto preview stops on provider error without retries', async ({ page }) => {
  let calls = 0
  await page.route('**/api/edit', (route) => {
    calls++
    return route.fulfill({ status: 429 })
  })
  await connect(page)
  await page.getByRole('button', { name: 'Guards Red', exact: true }).click()
  await expect(page.locator('.generate .primary')).toHaveText(/Preparing|Finding|Rendering/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText(/Render failed/)).toBeVisible()
  await page.waitForTimeout(1500)
  expect(calls).toBe(1)
  await expect(page.locator('.generate .primary')).toBeEnabled()
})
test('Import, body changes and clearing a draft with details', async ({ page }) => {
  await page.locator('.bar .upload').click()
  await page.locator('input[type=file]').first().setInputFiles('apps/web/public/silver.webp')
  await createLocalProject(page)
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
  await page.getByRole('button', { name: 'Guards Red', exact: true }).click()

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
  await page.getByRole('button', { name: 'Guards Red', exact: true }).click()
  await expect(page.locator('.generate .primary')).toHaveText(/Preparing|Finding|Rendering/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => calls).toBe(1)
  await page.locator('.previewState').getByText('Cancel').click()
  release()
  await page.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await page.waitForTimeout(1450)
  expect(calls).toBe(1)
  await expect(page.locator('.previewState')).toHaveCount(0)
  await expect(page.locator('.picture img').first()).toHaveAttribute('src', '/gt3.webp')
})
test('Model picker stays usable offline and sends the selected model', async ({ page }) => {
  await page.locator('.autoToggle').click()
  await expect(page.locator('.autoToggle')).toHaveAttribute('aria-checked', 'false')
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
  await expect(page.getByText('No API key to copy')).toBeVisible()
  await expect(page.getByText('Get a key', { exact: false })).toHaveAttribute(
    'href',
    'https://openrouter.ai/settings/keys',
  )
  await picker.click()
  await expect(page.getByRole('option')).not.toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('.settings input:not([type=password])')).toHaveCount(0)
  await providers.getByText('Custom API').click()
  await expect(picker).toHaveAttribute('data-value', 'private-editor')
  await providers.getByText('Claude').click()
  await pick(picker, 'claude-haiku-5-5')
  await providers.getByText('Gemini', { exact: true }).click()
  await pick(picker, 'gemini-3-pro-image')
  await expect(page.locator('#modelNote')).toContainText('$0.134')
  await providers.getByText('OpenAI').click()
  await pick(picker, 'gpt-image-2.6-flare')
  await expect(picker).toHaveAttribute('data-state', 'closed')
  await page.locator('input[type=password]').click()
  await page.locator('input[type=password]').fill('test-only')
  await page.getByText('Use this connection').click()
  await expect(page.locator('.connect')).toContainText('GPT Image 2.6 Flare')
  await page.locator('.connect').click()
  await expect(picker).toHaveAttribute('data-value', 'gpt-image-2.6-flare')
  await page.getByText('Use this connection').click()
  await page.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await page.locator('.generate .primary').click()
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
          { ...model, id: 'openai/gpt-image-2.6-flare', name: 'Test editor' },
          { ...model, id: 'recraft/remove-background', name: 'Background only' },
          { ...model, id: 'demo/reference', name: 'Not an editor', input_image_role: 'reference' },
        ],
      },
    })
  })
  await page.locator('.connect').click()
  const picker = page.getByRole('combobox', { name: 'Model', exact: true })
  await picker.click()
  await expect(page.getByRole('option')).toHaveCount(2)
  await page.keyboard.press('Escape')
  await pick(picker, 'openai/gpt-image-2.6-flare')
  await page.getByText('Continue with OpenRouter').click()
  await expect(page.locator('.connect')).toContainText('GPT Image 2.6 Flare', { timeout: 10000 })
  await page.locator('.connect').click()
  await expect(picker).toHaveAttribute('data-value', 'openai/gpt-image-2.6-flare')
})
test('A saved API connection survives reload and can be forgotten', async ({ page }) => {
  await connect(page)
  await expect(page.locator('.connect')).toHaveAttribute('data-tip', 'OpenAI')
  await page.reload()
  await expect(page.locator('.connect')).toHaveAttribute('data-tip', 'OpenAI')
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('test-only')
  await page.locator('.connect').click()
  await page.getByText('Forget', { exact: true }).click()
  await expect(page.locator('.ai')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('.connect')).toContainText('Connect AI')
})
test('Version menus protect the original and delete the selected version only', async ({ page }) => {
  await page.locator('.strip button').first().click({ button: 'right' })
  await expect(page.getByRole('menuitem', { name: 'Original protected' })).toHaveAttribute(
    'aria-disabled',
    'true',
  )
  await page.keyboard.press('Escape')
  await page.locator('.moreVersion').click()
  await page.getByRole('menuitem', { name: 'Delete version' }).click()
  await page.locator('.deleteVersion .primary').click()
  await expect(page.locator('.strip button:not(.add)')).toHaveCount(2)
  await page.locator('.save[aria-busy=false]').waitFor()
  await page.reload()
  await expect(page.locator('.strip button:not(.add)')).toHaveCount(2)
})
test('Comparison divider and actual photo edge track the same point after resize', async ({ page }) => {
  await page.getByText('Compare', { exact: true }).click()
  for (const width of [1220, 390]) {
    await page.setViewportSize({ width, height: 820 })
    const slider = page.locator('.slider')
    await slider.click({ position: { x: 72, y: 100 } })
    const [offset, clip] = await slider.evaluate((e) => {
      const rect = e.getBoundingClientRect()
      const cut = e.parentElement!.querySelector('.split')!.getBoundingClientRect()
      const left = cut.left + cut.width / 2 - rect.left
      const clip = (
        e.parentElement!.querySelector('.comparisonReference') as HTMLImageElement
      ).style.clipPath.match(/([\d.]+)%/)
      return [left, rect.width * (1 - Number(clip?.[1]) / 100)]
    })
    expect(Math.abs(offset - 72)).toBeLessThan(2)
    expect(Math.abs(offset - clip)).toBeLessThan(1)
    await slider.press('Home')
    await slider.press('ArrowRight')
    await expect(slider).toHaveAttribute('aria-valuenow', '1')
  }
})
test('Body kit edits preserve original pixels outside the locked rectangle', async ({ page }) => {
  await page.locator('.autoToggle').click()
  await expect(page.locator('.autoToggle')).toHaveAttribute('aria-checked', 'false')
  let prompt = ''
  await page.route('**/api/edit', (route) => {
    prompt = route.request().postDataJSON().prompt
    return route.fulfill({ json: { image: '/silver.webp' } })
  })
  await connect(page)
  await page.locator('.bar .upload').click()
  await page.locator('input[capture=environment]').setInputFiles('apps/web/public/gt3.webp')
  await createLocalProject(page)
  await expect(page.locator('.picture img').first()).toHaveAttribute('src', /^data:image/)
  const sample = () =>
    page
      .locator('.picture img')
      .first()
      .evaluate(async (el: HTMLImageElement) => {
        await el.decode()
        const c = document.createElement('canvas')
        c.width = el.naturalWidth
        c.height = el.naturalHeight
        const g = c.getContext('2d')!
        g.drawImage(el, 0, 0)
        return [g.getImageData(0, 0, 32, 32), g.getImageData(c.width / 2, c.height / 2, 32, 32)].map(
          (p) => Array.from(p.data),
        )
      })
  const [original, center] = await sample()
  await page.locator('aside button').nth(3).click()
  await page.getByText('Edit area', { exact: true }).click()
  await page.getByRole('button', { name: 'Rectangle', exact: true }).click()
  const box = (await page.locator('.picture canvas').boundingBox())!
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.3)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.7)
  await page.mouse.up()
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await page.getByText('Widebody', { exact: true }).click()
  await page.locator('.generate .primary').click()
  await expect(page.locator('.strip .chosen')).toHaveText('Widebody')
  const [outside, inside] = await sample()
  expect(outside).toEqual(original)
  expect(inside).not.toEqual(center)
  expect(prompt).toContain('LOCK existing paint')
  expect(prompt).toContain('fender flares')
  expect(prompt).toContain('bounding box')
})
test('Camera, photo import, local car cutout and AI scene create a distinct version', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Run the real local segmentation model once')
  await page.setViewportSize({ width: 390, height: 844 })
  let calls = 0
  await page.route('**/api/edit', (route) => {
    calls++
    return route.fulfill({ json: { image: '/silver.webp' } })
  })
  await page.locator('.bar .upload').click()
  await expect(page.locator('input[capture=environment]')).toHaveCount(1)
  await page.locator('input[capture=environment]').setInputFiles('apps/web/public/gt3.webp')
  await expect(page.getByRole('combobox', { name: 'Background' })).toContainText('Private garage')
  await createLocalProject(page)
  await page.locator('.strip .chosen').click({ button: 'right' })
  await page.getByText('Change background', { exact: true }).click()
  await expect(page.locator('.scenePhoto .previewProcess')).toHaveCount(0, { timeout: 25000 })
  await expect(page.locator('.sceneStatus p')).toContainText('Auto protection')
  await expect(page.locator('.sceneTools')).toHaveCount(0)
  const sample = () =>
    page
      .locator('.scenePhoto img, .picture img')
      .last()
      .evaluate(async (el: HTMLImageElement) => {
        await el.decode()
        const c = document.createElement('canvas')
        c.width = el.naturalWidth
        c.height = el.naturalHeight
        const g = c.getContext('2d')!
        g.drawImage(el, 0, 0)
        return [0.5, 0.07].map((y) => Array.from(g.getImageData(c.width * 0.5, c.height * y, 8, 8).data))
      })
  const before = await sample()
  await page.route('https://openrouter.ai/**', (route) => route.abort())
  await page.locator('.sceneFlow .primary').click()
  await page.getByText('OpenAI', { exact: true }).click()
  await page.locator('input[type=password]').fill('test-only')
  await page.getByText('Use this connection').click()
  expect(calls).toBe(0)
  await page.getByText('Generate background').click()
  await expect(page.locator('.strip .chosen')).toHaveText('Private garage')
  expect(calls).toBe(1)
  const after = await sample()
  expect(after[0]).toEqual(before[0])
  expect(after[1]).not.toEqual(before[1])
  await expect(page.locator('.strip button').first()).toHaveText('Original')
})
test('Claude via OpenRouter only analyzes after confirmation and preserves the image connection', async ({
  page,
}) => {
  await page.locator('.autoToggle').click()
  await expect(page.locator('.autoToggle')).toHaveAttribute('aria-checked', 'false')
  const requests: string[] = []
  await page.route('https://openrouter.ai/**', (route) => {
    if (route.request().url().endsWith('/chat/completions')) {
      requests.push(route.request().postDataJSON().model)
      return route.fulfill({
        json: { choices: [{ message: { content: 'Fit the rear wing and preserve the paint.' } }] },
      })
    }
    return route.fulfill({ json: { data: [], endpoints: [] } })
  })
  await page.locator('.connect').click()
  await page.locator('input[type=password]').fill('fake-key')
  await page.getByText('Use this connection').click()
  await expect(page.locator('.modal')).toHaveCount(0)
  await page.locator('.connect').click()
  await page.locator('.providers').getByText('Claude').click()
  await page.getByText('Use Claude via OpenRouter').click()
  await expect(page.locator('.modal')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.connect')).toHaveAttribute('data-tip', 'OpenRouter')
  await page.locator('aside button').nth(3).click()
  await page.getByText('Rear wing', { exact: true }).click()
  await page.locator('.inspectRender').click()
  await page.getByText('Optional analysis with Claude').click()
  expect(requests).toEqual([])
  await page.getByText('Refine prompt').click()
  await expect(page.getByText('Send & generate')).toBeVisible()
  expect(requests).toEqual(['anthropic/claude-sonnet-5.5'])
})
test('Automatic kit protection follows the selected part, requires no tracing and preserves the roof', async ({
  page,
  browserName,
}) => {
  await page.locator('.autoToggle').click()
  await expect(page.locator('.autoToggle')).toHaveAttribute('aria-checked', 'false')
  test.skip(browserName !== 'chromium', 'Test the actual local detector once')
  let calls = 0
  await page.route('**/api/edit', (route) => {
    calls++
    return route.fulfill({ json: { image: '/silver.webp' } })
  })
  await connect(page)
  const sample = () =>
    page
      .locator('.picture img')
      .first()
      .evaluate(async (el: HTMLImageElement) => {
        await el.decode()
        const c = document.createElement('canvas')
        c.width = el.naturalWidth
        c.height = el.naturalHeight
        const g = c.getContext('2d')!
        g.drawImage(el, 0, 0)
        return [
          g.getImageData(c.width * 0.55, c.height * 0.3, 20, 20),
          g.getImageData(c.width * 0.68, c.height * 0.67, 20, 20),
        ].map((p) => Array.from(p.data))
      })
  const [roof, lower] = await sample()
  await page.locator('aside button').nth(3).click()
  await page.getByText('Rear wing', { exact: true }).click()
  const controls = page.locator('.protectionTrigger')
  await expect(controls).toHaveAttribute('aria-label', 'Auto protection', { timeout: 20000 })
  const thumb = page.locator('.picture canvas')
  await expect(thumb).toHaveCount(1)
  const wing = await thumb.evaluate((c) => (c as HTMLCanvasElement).toDataURL('image/webp', 0.3))
  const flip = page.getByText('Flip side', { exact: true })
  await controls.click()
  await flip.click()
  await expect(page.locator('.areaMenu')).toHaveCount(0)
  await expect(controls).toBeFocused()
  await expect
    .poll(() =>
      thumb.evaluate(
        (c, previous) => (c as HTMLCanvasElement).toDataURL('image/webp', 0.3) !== previous,
        wing,
      ),
    )
    .toBeTruthy()
  await controls.click()
  await flip.click()
  await expect(page.locator('.areaMenu')).toHaveCount(0)
  await expect(controls).toBeFocused()
  await page.getByText('Side skirts', { exact: true }).click()
  await expect
    .poll(() =>
      thumb.evaluate(
        (c, previous) => (c as HTMLCanvasElement).toDataURL('image/webp', 0.3) !== previous,
        wing,
      ),
    )
    .toBeTruthy()
  await controls.click()
  await page.getByRole('menuitem', { name: 'Full image' }).click()
  await expect(page.locator('.areaMenu')).toHaveCount(0)
  await expect(controls).toBeFocused()
  await expect(thumb).toHaveCount(0)
  await controls.click()
  await page.getByRole('menuitem', { name: 'Auto protection' }).click()
  await expect(page.locator('.areaMenu')).toHaveCount(0)
  await expect(controls).toHaveAttribute('aria-label', 'Auto protection')
  await page.locator('.inspectRender').click()
  await expect(page.locator('.review .checkArea canvas')).toBeVisible()
  expect(calls).toBe(0)
  await expect(page.locator('.autoPreview input')).not.toBeChecked()
  await page.getByText('Send & generate').click()
  await expect(page.locator('.strip .chosen')).toHaveText('Side skirts')
  expect(calls).toBe(1)
  const [kept, changed] = await sample()
  expect(kept).toEqual(roof)
  expect(changed).not.toEqual(lower)
})
test('Versions are discoverable and switchable without a context menu', async ({ page }) => {
  for (const width of [1366, 375]) {
    await page.setViewportSize({ width, height: 820 })
    const button = page.locator('.versionsButton')
    await expect(button).toContainText('3/3')
    await button.click()
    const choices = page.locator('.versionChoices button')
    await expect(choices).toHaveCount(3)
    await expect(choices.last()).toHaveAttribute('aria-pressed', 'true')
    await choices.first().click()
    await expect(button).toContainText('1/3')
    await expect(page.locator('.strip .chosen')).toHaveText('Original')
    await button.click()
    await expect(page.locator('.deleteActive')).toHaveCount(0)
    await choices.last().click()
    await expect(page.locator('.strip .chosen')).toHaveText('Lava Orange')
  }
})
test('Failed scene detection can retry without manual tracing or a paid request', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  let calls = 0
  await page.route('**/api/edit', (route) => {
    calls++
    return route.abort()
  })
  const url = '**/assets/car.worker-*.js'
  await page.route(url, (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: "self.onmessage=()=>postMessage('unavailable')",
    }),
  )
  await page.locator('.versionsButton').click()
  await page.getByText('Change background', { exact: true }).click()
  await expect(page.locator('.sceneStatus')).toContainText('Detector unavailable')
  await expect(page.getByText('Adjust', { exact: true })).toHaveCount(0)
  await expect(page.locator('.sceneFlow .primary')).toBeDisabled()
  await page.unroute(url)
  await page.locator('.sceneStatus button').click()
  await expect(page.locator('.sceneStatus')).toContainText('Auto protection', { timeout: 25000 })
  await expect(page.locator('.sceneFlow .primary')).toBeEnabled()
  expect(calls).toBe(0)
})
test('Masked final render compensates a known translation before compositing', async ({
  page,
  browserName,
}) => {
  await page.locator('.autoToggle').click()
  await expect(page.locator('.autoToggle')).toHaveAttribute('aria-checked', 'false')
  test.skip(browserName !== 'chromium')
  const { shifted, anchor } = await page
    .locator('.picture img')
    .first()
    .evaluate(async (el: HTMLImageElement) => {
      await el.decode()
      const c = document.createElement('canvas')
      c.width = el.naturalWidth
      c.height = el.naturalHeight
      const g = c.getContext('2d')!
      g.drawImage(el, 3, -2)
      const anchor = Array.from(g.getImageData(703, 498, 40, 40).data)
      g.fillStyle = '#ff0000'
      g.fillRect(803, 498, 20, 20)
      return { shifted: c.toDataURL(), anchor }
    })
  await page.route('**/api/edit', (route) => route.fulfill({ json: { image: shifted } }))
  await connect(page)
  await page.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await page.locator('.generate .primary').click()
  await expect(page.locator('.strip .chosen')).toHaveText('Emerald Green')
  const result = await page
    .locator('.picture img')
    .first()
    .evaluate(async (el: HTMLImageElement) => {
      await el.decode()
      const c = document.createElement('canvas')
      c.width = el.naturalWidth
      c.height = el.naturalHeight
      const g = c.getContext('2d')!
      g.drawImage(el, 0, 0)
      return {
        anchor: Array.from(g.getImageData(700, 500, 40, 40).data),
        edit: Array.from(g.getImageData(800, 500, 1, 1).data),
      }
    })
  expect(result.edit).toEqual([255, 0, 0, 255])
  expect(result.anchor).toEqual(anchor)
})
test('Compare follows the source of the current render, including a manual reference and a fresh start', async ({
  page,
}) => {
  let calls = 0
  await page.route('**/api/edit', (route) => {
    calls++
    return route.fulfill({ json: { image: '/wheels.webp' } })
  })
  const compare = page.getByRole('button', { name: 'Compare versions', exact: true })
  const ref = page.locator('.compare .car[aria-pressed=true]')
  const current = page.locator('.compare .car:disabled')
  await connect(page)
  await expect(page.locator('.autoToggle')).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await page.getByText('Save version', { exact: true }).waitFor({ timeout: 15000 })
  await compare.click()
  await expect(ref).toContainText('Lava Orange')
  await expect(current).toContainText('AI render')
  await page.keyboard.press('Escape')
  await page.getByText('Save version', { exact: true }).click()
  await expect(page.locator('.strip .chosen')).toHaveText('Emerald Green')
  await expect(page.locator('.swatches .chosen')).toHaveAttribute('data-tip', 'Emerald Green')
  await expect(page.locator('.chip')).toHaveCount(0)
  await compare.click()
  await expect(ref).toContainText('Lava Orange')
  await expect(current).toContainText('Emerald Green')
  await page.locator('.compare .car').filter({ hasText: 'Cobalt Blue' }).click()
  await expect(page.locator('.slider')).toBeVisible()
  await expect(page.locator('.picture img').last()).toHaveAttribute('src', '/wheels.webp')
  await page.getByText('Done', { exact: true }).click()
  await compare.click()
  await expect(ref).toContainText('Cobalt Blue')
  await page.keyboard.press('Escape')
  await page.locator('.strip .add').click()
  await page.getByRole('menuitem', { name: 'Apply settings to original' }).click()
  await expect(page.locator('.strip .chosen')).toHaveText('Original')
  await expect(page.locator('.chip')).toContainText('Emerald Green')
  await compare.click()
  await expect(current).toContainText('Original')
  await expect(ref).toContainText('Emerald Green')
  await page.keyboard.press('Escape')
  await page.locator('.strip').getByText('Lava Orange').click()
  await expect(page.locator('.chip')).toHaveCount(0)
  await compare.click()
  await expect(ref).toContainText('Original')
  await page.keyboard.press('Escape')
  await page.locator('.strip').getByText('Original').click()
  await expect(page.locator('.chip')).toContainText('Emerald Green')
  await page.waitForTimeout(1400)
  expect(calls).toBe(1)
})
test('Interior and exterior views use separate controls and save cabin settings', async ({ page }) => {
  const workers: string[] = []
  page.on('worker', (worker) => workers.push(worker.url()))
  await page.locator('.bar .upload').click()
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles(['apps/web/public/gt3.webp', 'apps/web/public/silver.webp'])
  await expect(page.locator('.importSet .outsideTag')).toHaveCount(2)
  expect(workers.filter((url) => url.includes('car.worker'))).toHaveLength(0)
  await pick(page.locator('.viewTypeRow .choice'), 'interior')
  await expect(page.locator('.importSet .insideTag')).toHaveCount(1)
  await createLocalProject(page)
  await expect(page.locator('.eyebrow .photoType [aria-pressed=true]')).toHaveText('Interior')
  await expect(page.locator('.listLink')).toHaveCount(0)
  await page.locator('.materialGrid').getByText('Leather').click()
  await page.locator('.cabinForm .swatches button').nth(3).click()
  await expect(page.locator('.chip')).toContainText('Leather')
  await page.locator('.viewSwitch button').last().click()
  await expect(page.locator('.eyebrow .photoType [aria-pressed=true]')).toHaveText('Exterior')
  await expect(page.locator('.chip')).toHaveCount(0)
  await page.locator('.viewSwitch button').first().click()
  await expect(page.locator('.materialGrid [aria-pressed=true]')).toHaveText('Leather')
  await page.locator('.save[aria-busy=false]').waitFor()
  await page.reload()
  await expect(page.locator('.eyebrow .photoType [aria-pressed=true]')).toHaveText('Interior')
  await page.locator('.generate .primary').click()
  await expect(page.locator('.reviewList')).toContainText('Leather')
})
test('The color picker commits a single choice, and provider tabs adapt to mobile', async ({ page }) => {
  let calls = 0
  await page.route('**/api/edit', (r) => {
    calls++
    return r.fulfill({ json: { image: '/wheels.webp' } })
  })
  await connect(page)
  await page.locator('.connect').click()
  const tabs = page.locator('.providers')
  await expect(tabs).toHaveAttribute('aria-orientation', 'vertical')
  await expect(tabs.locator('[aria-selected=true]')).toContainText('OpenAI')
  await tabs.locator('[aria-selected=true]').focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(tabs.locator('[aria-selected=true]')).toContainText('Gemini')
  await expect(tabs.locator('.activeProvider')).toHaveCount(1)
  await page.setViewportSize({ width: 375, height: 720 })
  await expect(tabs).toHaveAttribute('aria-orientation', 'horizontal')
  await expect(page.locator('.modal.ai')).toBeInViewport()
  await page.keyboard.press('Escape')
  const field = page.getByRole('button', { name: 'Custom color', exact: true })
  await field.click()
  await expect(page.locator('.colorPanel')).toBeVisible()
  const hex = page.getByLabel('HEX', { exact: true })
  await hex.fill('#cc')
  await expect(page.getByText('Apply color')).toBeDisabled()
  await hex.fill('7799bb')
  await page.waitForTimeout(1400)
  expect(calls).toBe(0)
  await page.locator('.colorPanel').getByText('Cancel').click()
  await expect(page.locator('.chip')).toHaveCount(0)
  await field.click()
  await hex.fill('#7799bb')
  await page.getByText('Apply color').click()
  await expect(page.locator('.chip')).toContainText('#7799BB')
  await expect(page.getByText('Save version', { exact: true })).toBeVisible({ timeout: 15000 })
  expect(calls).toBe(1)
})
test('Signature toggles change only the exported copy and persist', async ({ page }) => {
  await page.locator('.bar .export').click()
  const checkbox = page.getByRole('switch', { name: 'OpenCarMods signature' })
  await expect(checkbox).toBeChecked()
  const pic = page.locator('.exportPhoto img')
  async function sample() {
    await pic.waitFor()
    const pending = page.waitForEvent('download')
    await page.locator('.exportActions .primary').click()
    const file = await readFile(await (await pending).path())
    const result = await pic.evaluate(async (e) => {
      const img = e as HTMLImageElement
      await img.decode()
      const c = document.createElement('canvas')
      c.width = c.height = 2
      const g = c.getContext('2d')!
      const scale = Math.min(img.naturalWidth / 1320, img.naturalHeight / 620)
      const x = img.naturalWidth - Math.round(225 * scale)
      const y = img.naturalHeight - Math.round(50 * scale)
      g.drawImage(img, x, y, 2, 2, 0, 0, 2, 2)
      return Array.from(g.getImageData(0, 0, 2, 2).data)
    })
    expect(result.filter((_, i) => i % 4 === 3)).toEqual([255, 255, 255, 255])
    return { result, file }
  }
  const branded = await sample()
  await checkbox.click()
  const clean = await sample()
  expect(branded.result).not.toEqual(clean.result)
  expect(branded.file.equals(clean.file)).toBe(false)
  await page.keyboard.press('Escape')
  await page.locator('.bar .export').click()
  await expect(checkbox).not.toBeChecked()
  const reopened = await sample()
  expect(reopened.result).toEqual(clean.result)
  expect(reopened.file.equals(clean.file)).toBe(true)
})
test('Surface edits preserve the backdrop even if the provider replaces the entire image', async ({
  page,
}) => {
  const sample = () =>
    page
      .locator('.picture img')
      .first()
      .evaluate(async (el: HTMLImageElement) => {
        await el.decode()
        const c = document.createElement('canvas')
        c.width = el.naturalWidth
        c.height = el.naturalHeight
        const g = c.getContext('2d')!
        g.drawImage(el, 0, 0)
        const rgb = (x: number, y: number) =>
          Array.from(g.getImageData(c.width * x, c.height * y, 1, 1).data)
        const sky = rgb(0.5, 0.257),
          wall = rgb(0.94, 0.5),
          car = rgb(0.5, 0.53)
        g.fillStyle = '#ff0000'
        g.fillRect(0, 0, c.width, c.height)
        return { sky, wall, car, red: c.toDataURL() }
      })
  const before = await sample()
  await page.route('**/api/edit', (route) => route.fulfill({ json: { image: before.red } }))
  await connect(page)
  await page.getByRole('button', { name: 'Guards Red', exact: true }).click()
  await page.getByText('Save version', { exact: true }).waitFor({ timeout: 15000 })
  const after = await sample()
  expect(after.sky).toEqual(before.sky)
  expect(after.wall).toEqual(before.wall)
  expect(after.car).toEqual([255, 0, 0, 255])
})
test('Render commits a blue brush stroke and manual changes never show a stale render', async ({
  page,
}) => {
  let calls = 0
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/edit', async (route) => {
    calls++
    await gate
    await route.fulfill({ json: { image: '/wheels.webp' } })
  })
  await connect(page)
  const src = await page.locator('.picture img').first().getAttribute('src')
  await page.getByText('Edit area', { exact: true }).click()
  await page.getByRole('button', { name: 'Guards Red', exact: true }).click()
  await page.locator('.picture canvas').click()
  await page.locator('.generate .primary').click()
  await expect(page.locator('.stage.painting')).toHaveCount(0)
  await expect(page.locator('.previewState')).toContainText('Rendering')
  await expect.poll(() => calls).toBe(1)
  release()
  await expect(page.locator('.generate .primary')).toHaveText('Save version', { timeout: 15000 })
  await expect(page.locator('.picture img').first()).not.toHaveAttribute('src', src!)
  await page.locator('.autoToggle').click()
  await page.getByRole('button', { name: 'Miami Teal', exact: true }).click()
  await expect(page.locator('.picture img').first()).toHaveAttribute('src', src!)
  await expect(page.locator('.generate .primary')).toHaveText('Render now')
  expect(calls).toBe(1)
})
test('Changing protection offers to keep an unsaved render without another request', async ({
  page,
}) => {
  let calls = 0
  await page.route('**/api/edit', async (r) => {
    calls++
    await r.fulfill({ json: { image: '/wheels.webp' } })
  })
  await connect(page)
  await page.getByRole('button', { name: 'Guards Red', exact: true }).click()
  await expect(page.locator('.generate .primary')).toHaveText('Save version', { timeout: 15000 })
  const picture = page.locator('.picture img').first()
  const rendered = await picture.getAttribute('src')
  const full = async () => {
    await page.locator('.protectionTrigger').click()
    await page.getByRole('menuitem', { name: 'Full image' }).click()
  }
  await full()
  await page.locator('.changeArea').getByText('Cancel').click()
  await expect(picture).toHaveAttribute('src', rendered!)
  await expect(page.locator('.protectionTrigger')).toHaveAttribute('aria-label', 'Auto protection')
  await full()
  await page.locator('.changeArea .primary').click()
  await expect(page.locator('.strip .chosen')).toHaveText('Lava Orange')
  await expect(page.locator('.chips')).toContainText('Guards Red')
  await expect(page.locator('.protectionTrigger')).toHaveAttribute('aria-label', 'Full image')
  await page.locator('.strip').getByText('Guards Red').click()
  await expect(picture).toHaveAttribute('src', rendered!)
  await page.locator('.strip').getByText('Lava Orange').click()
  await expect(page.locator('.chips')).toContainText('Guards Red')
  await expect(page.locator('.generate .primary')).toHaveText('Render now')
  expect(calls).toBe(1)
})
test('Draft survives reload, saves once after idle, and the original stays pinned', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  await page.setViewportSize({ width: 360, height: 800 })
  let calls = 0
  await page.route('**/api/edit', (route) => {
    calls++
    return route.fulfill({ json: { image: '/wheels.webp' } })
  })
  await connect(page)
  await page.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await expect(page.locator('.strip .draftTile.chosen')).toBeVisible({ timeout: 15000 })
  await page.locator('.save[aria-busy=false]').waitFor({ state: 'attached' })
  await page.reload()
  await expect(page.locator('.strip .draftTile.chosen')).toBeVisible({ timeout: 10000 })
  await expect(page.locator('.strip .chosen')).toHaveText('Emerald Green', { timeout: 20000 })
  await expect(page.locator('.strip .draftTile')).toHaveCount(0)
  expect(calls).toBe(1)
  const original = page.locator('.strip button').first()
  const x = (await original.boundingBox())!.x
  const moved = await page.locator('.versionRail').evaluate((el) => {
    el.scrollLeft = 0
    el.scrollLeft = el.scrollWidth
    return el.scrollLeft
  })
  expect(moved).toBeGreaterThan(0)
  expect((await original.boundingBox())!.x).toBe(x)
  await original.click()
  await expect(page.locator('.picture img').first()).toHaveAttribute('src', '/silver.webp')
})
test('The brush remains available when the detector cannot find the car', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  await page.route('**/assets/car.worker-*.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: "self.onmessage=()=>postMessage('unavailable')",
    }),
  )
  await page.locator('.bar .upload').click()
  await page.locator('input[type=file]').first().setInputFiles('apps/web/public/silver.webp')
  await createLocalProject(page)
  await page.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await page.getByRole('button', { name: 'Check the area' }).click({ timeout: 8000 })
  await page.getByRole('menuitem', { name: 'Edit area' }).click()
  await page.locator('.picture canvas').click()
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Custom area' })).toBeVisible()
  await expect(page.locator('.chip')).toContainText('Emerald Green')
})
