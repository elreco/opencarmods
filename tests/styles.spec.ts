import { createLocalProject } from './pick'
import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
test.use({ serviceWorkers: 'block' })
test.beforeEach(async ({ page }) => {
  await page.route('https://openrouter.ai/**', (r) => r.fulfill({ json: { data: [] } }))
  await page.addInitScript(() => localStorage.setItem('autoPreview', 'off'))
  await page.goto('/')
  await page.locator('main[aria-busy=false]').waitFor()
})
async function connect(p: Page) {
  await p.locator('.connect').click()
  await p.getByText('OpenAI', { exact: true }).click()
  await p.locator('input[type=password]').fill('test-only')
  await p.getByText('Use this connection').click()
}
test('Styles are editable, saved in the garage and replayable on the original', async ({ page: p }) => {
  await connect(p)
  await p.route('**/api/edit', (r) => r.fulfill({ json: { image: '/wheels.webp' } }))
  await p.locator('.openStyles').click()
  await expect(p.locator('.look')).toHaveCount(9)
  await p.locator('.look').filter({ hasText: 'Track Edition' }).click()
  await p.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await p.locator('.bar .save').click()
  await p.locator('.viewHistory').first().click()
  await p.getByText('Save draft', { exact: true }).click()
  await expect(p.locator('.config')).toHaveCount(1)
  await p.getByRole('button', { name: 'Duplicate settings', exact: true }).click()
  await expect(p.locator('.config')).toHaveCount(2)
  await p.keyboard.press('Escape')
  await p.locator('.inspectRender').click()
  await expect(p.locator('.reviewList')).toContainText('Emerald Green')
  await p.locator('.autoPreview input').uncheck()
  await p.getByText('Send & generate').click()
  await expect(p.locator('.strip .chosen')).toHaveText('Track Edition')
  await p.locator('.bar .save').click()
  await p.locator('.viewHistory').first().click()
  await p.getByRole('button', { name: 'Include in comparison', exact: true }).first().click()
  await p.getByText('Compare 2 / 4').click()
  await expect(p.locator('.garageDetails .resultsGrid img')).toHaveCount(2)
  await p.getByText('Done', { exact: true }).click()
  const download = p.waitForEvent('download')
  await p.getByText('Build sheet', { exact: true }).click()
  expect((await download).suggestedFilename()).toMatch(/png$/)
  await p.locator('.modal').getByText('Rebuild from original').click()
  await expect(p.locator('.strip .chosen')).toHaveText('Original')
  await expect(p.locator('.chips')).toContainText('Emerald Green')
})
test('Mobile inspiration uses only chosen details, preserves draft and sends a second photo after confirmation', async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 375, height: 812 })
  let calls = 0
  await connect(p)
  await p.route('**/api/edit', (r) => {
    const data = r.request().postDataJSON()
    expect(data.images).toHaveLength(2)
    expect(data.prompt).toContain('Transfer ONLY these features to the first car: Wheels')
    calls++
    return r.fulfill({ json: { image: '/wheels.webp' } })
  })
  await p.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await p.locator('.openStyles').click()
  await p.locator('.labTabs').getByText('Inspiration').click()
  await p.locator('.lab input[type=file]').setInputFiles('apps/web/public/silver.webp')
  await p.locator('.featurePills').getByText('Wheels').click()
  await p.getByText('Apply inspiration').click()
  await expect(p.locator('.chips')).toContainText('Inspiration')
  await expect(p.locator('.chips')).toContainText('Emerald Green')
  await p.locator('.save[aria-busy=false]').waitFor()
  await p.reload()
  await p.locator('.inspectRender').click()
  await expect(p.locator('.reviewPics img')).toHaveCount(2)
  expect(calls).toBe(0)
  await p.locator('.autoPreview input').uncheck()
  await p.getByText('Send & generate').click()
  await expect(p.locator('.strip .chosen')).toHaveText('2 changes')
  expect(calls).toBe(1)
})
test('Explore runs exactly three independent edits and keeps all variants', async ({ page: p }) => {
  await connect(p)
  const prompts: string[] = []
  await p.route('**/api/edit', async (r) => {
    prompts.push(r.request().postDataJSON().prompt)
    await r.fulfill({ json: { image: '/silver.webp' } })
  })
  await p.locator('.openStyles').click()
  await p.locator('.labTabs').getByText('Explore').click()
  await expect(p.locator('.lookGrid [aria-pressed=true]')).toHaveCount(3)
  expect(prompts).toHaveLength(0)
  await p.getByText('Generate 3 variants').click()
  await expect(p.locator('.resultsGrid button:enabled')).toHaveCount(3, { timeout: 16000 })
  expect(new Set(prompts).size).toBe(3)
  await p.locator('.resultsGrid button').first().click()
  await expect(p.locator('.strip .chosen')).toHaveText('OEM+')
  await expect(p.locator('.strip button:not(.add)')).toHaveCount(6)
  await p.locator('.save[aria-busy=false]').waitFor()
  await p.reload()
  await expect(p.locator('.strip button:not(.add)')).toHaveCount(6)
  expect(prompts).toHaveLength(3)
})
test('Community style files roundtrip without credentials and reject unsupported data', async ({
  page: p,
}) => {
  await p.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await p.locator('.openStyles').click()
  await p.locator('.labTabs').getByText('Community').click()
  await p.getByPlaceholder('Style name').fill('Alpine')
  await p.getByText('Save style', { exact: true }).click()
  await expect(p.locator('.look')).toHaveCount(2)
  const dl = p.waitForEvent('download')
  await p.getByRole('button', { name: 'Export style', exact: true }).last().click()
  const data = await readFile(await (await dl).path())
  const style = JSON.parse(data.toString()).styles[0]
  expect(style.mods[0].hex).toBe('#19805D')
  expect(Object.keys(style).sort()).toEqual(['mods', 'name', 'thumbnail'])
  await p.getByRole('button', { name: 'Remove style', exact: true }).click()
  await p
    .locator('.lab input[type=file]')
    .setInputFiles({ name: 'style.json', mimeType: 'application/json', buffer: data })
  await p.locator('.look').filter({ hasText: 'Alpine' }).click()
  await expect(p.locator('.chips')).toContainText('Emerald Green')
})
test('Vehicle analysis is opt-in and protects suggested areas on the analyzed photo', async ({
  page: p,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Runs the complete detector for an imported photo')
  await connect(p)
  let analysis = 0
  await p.route('**/api/identify', (r) => {
    expect(r.request().postDataJSON()).toMatchObject({ provider: 'openai', vision: 'gpt-6.3-astra' })
    analysis++
    return r.fulfill({
      json: {
        make: 'BMW',
        model: 'M3',
        generation: 'E46',
        year: '2003',
        trim: '',
        color: 'Orange',
        existing: 'Wing',
        protectedAreas: [{ x: 0.47, y: 0.43, w: 0.1, h: 0.13 }],
      },
    })
  })
  await p.route('**/api/edit', (r) => r.fulfill({ json: { image: '/silver.webp' } }))
  await p.locator('.bar .upload').click()
  await p.locator('input[type=file]').first().setInputFiles('apps/web/public/gt3.webp')
  await p.locator('.identifyUpload').click()
  const vision = p.getByRole('combobox', { name: 'Vision provider' })
  await expect(vision.locator('.providerMark')).toHaveAttribute('src', '/providers/openai.svg')
  await vision.click()
  await expect(p.getByRole('option', { name: /GPT-6.2 Sol/ })).toBeVisible()
  await p.getByRole('option', { name: /Higher cost/ }).click()
  expect(analysis).toBe(0)
  await p.getByText('Send & identify').click()
  await expect(p.getByLabel('Visible modifications')).toHaveValue('Wing')
  await expect(p.getByLabel('Current color')).toHaveValue('Orange')
  await expect(p.locator('.identityMap button')).toHaveCount(1)
  await p.getByText('Confirm vehicle').click()
  await expect(p.locator('.importFlow .identifyUpload')).toContainText('BMW M3')
  await createLocalProject(p)
  await expect(p.locator('.importPhoto')).toHaveCount(0)
  const sample = () =>
    p
      .locator('.picture img')
      .first()
      .evaluate(async (el: HTMLImageElement) => {
        await el.decode()
        const c = document.createElement('canvas')
        c.width = el.naturalWidth
        c.height = el.naturalHeight
        const g = c.getContext('2d')!
        g.drawImage(el, 0, 0)
        return [0.5, 0.63].map((x) =>
          Array.from(g.getImageData(c.width * x, c.height * 0.51, 6, 6).data),
        )
      })
  const before = await sample()
  await p.locator('.openStyles').click()
  await expect(p.locator('.look').filter({ hasText: 'Track Edition' })).toContainText('Suggested')
  await p.locator('.look').filter({ hasText: 'Track Edition' }).click()
  await p.locator('.inspectRender').click({ timeout: 20000 })
  await p.locator('.autoPreview input').uncheck()
  await p.getByText('Send & generate').click()
  await expect(p.locator('.strip .chosen')).toHaveText('Track Edition')
  const after = await sample()
  expect(after[0]).toEqual(before[0])
  expect(after[1]).not.toEqual(before[1])
  expect(analysis).toBe(1)
})
test('Explore varies the current settings and stops new work on failure', async ({ page: p }) => {
  await connect(p)
  let calls = 0
  await p.route('**/api/edit', async (r) => {
    calls++
    const attempt = calls
    expect(r.request().postDataJSON().prompt).toContain('#19805D')
    if (attempt === 1) return r.fulfill({ status: 403 })
    await new Promise((resolve) => setTimeout(resolve, 300))
    return r.fulfill({ json: { image: '/wheels.webp' } })
  })
  await p.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await p.locator('.moreIdeas').click()
  await p.locator('.featurePills').getByText('Concept').click()
  await p.getByText('Generate 4 variants').click()
  await expect(p.locator('.lab [role=alert]')).toBeVisible()
  await expect(p.locator('.lab').getByText('Back to choices')).toBeVisible()
  expect(calls).toBe(2)
  await expect(p.locator('.resultsGrid button:enabled')).toHaveCount(1)
})
test('Saved inspiration and settings survive project file export and import without connecting', async ({
  page: p,
}) => {
  await p.locator('.openStyles').click()
  await p.locator('.labTabs').getByText('Inspiration').click()
  await p.locator('.lab input[type=file]').setInputFiles('apps/web/public/silver.webp')
  await p.locator('.featurePills').getByText('Paint').click()
  await p.getByText('Apply inspiration').click()
  await p.locator('.bar .save').click()
  await p.locator('.viewHistory').first().click()
  await p.getByPlaceholder('Configuration name').fill('Finish A')
  await p.getByText('Save draft', { exact: true }).click()
  await expect(p.locator('.config')).toHaveCount(1)
  await p.keyboard.press('Escape')
  await p.locator('.bar .export').click()
  const download = p.waitForEvent('download')
  await p.getByText('Save project file').click()
  const buffer = await readFile(await (await download).path())
  await p.keyboard.press('Escape')
  await p.locator('.strip button').first().click()
  await p
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: 'demo.opencarmods', mimeType: 'application/zip', buffer })
  await expect(p.locator('.strip .chosen')).toHaveText('Lava Orange')
  await p.locator('.bar .save').click()
  await expect(p.locator('.viewHistory')).toHaveCount(2)
  await p.locator('.viewHistory').first().click()
  await p.locator('.config').filter({ hasText: 'Finish A' }).click()
  await p.locator('.generate .primary').click()
  await expect(p.locator('.reviewPics img')).toHaveCount(2)
  await expect(p.locator('.reviewList')).toContainText('Paint')
})
