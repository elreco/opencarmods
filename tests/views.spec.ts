import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { pick } from './pick'
test.use({ serviceWorkers: 'block' })
test.beforeEach(async ({ page }) => {
  await page.route('https://openrouter.ai/**', (r) => r.fulfill({ json: { data: [] } }))
  await page.addInitScript(() => localStorage.setItem('autoPreview', 'off'))
  await page.goto('/')
  await page.locator('main[aria-busy=false]').waitFor()
})
const photos = ['silver', 'wheels', 'gt3'].map((n) => 'apps/web/public/' + n + '.webp')
async function load(p: Page) {
  await p.locator('.bar .upload').click()
  await p.locator('input[type=file]').first().setInputFiles(photos)
  await p.getByText('Use originals', { exact: true }).click()
  await expect(p.locator('.openViews')).toContainText('1/3')
}
test('View histories, guide, local garage and project roundtrip', async ({ page: p }) => {
  await load(p)
  await p.getByTitle('Emerald Green', { exact: true }).click()
  await p.locator('.stageTop [aria-label="Next view"]').click()
  await expect(p.locator('.chip')).toHaveCount(0)
  await p.locator('.stageTop [aria-label="Previous view"]').click()
  await expect(p.locator('.chips')).toContainText('Emerald Green')
  await p.locator('.openViews').click()
  await p.getByText('Guided capture').click()
  await p.locator('.viewsPanel input[capture]').setInputFiles(photos[0])
  await expect(p.locator('.orbit button').first()).toBeDisabled()
  await p.getByText('Done', { exact: true }).click()
  await p.getByText('Organize').click()
  await p.getByTitle('Move earlier').last().click()
  await expect(p.getByLabel('Angle 3')).toHaveText('Front')
  await p.getByTitle('Delete view').last().click()
  await p.getByText('Delete', { exact: true }).click()
  await p.getByText('Done', { exact: true }).click()
  await p.locator('.viewGrid button').nth(2).click()
  await p.locator('.save[aria-busy=false]').waitFor()
  await p.reload()
  await expect(p.locator('.openViews')).toContainText('3/3')
  await p.locator('.bar .export').click()
  const download = p.waitForEvent('download')
  await p.getByText('Save project file').click()
  const buffer = await readFile(await (await download).path())
  await p.keyboard.press('Escape')
  await p.locator('.stageTop [aria-label="Previous view"]').click()
  await p
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name: 'views.opencarmods', mimeType: 'application/zip', buffer })
  await expect(p.locator('.openViews')).toContainText('3/3')
  await p.locator('.openViews').click()
  await expect(p.locator('.viewGrid')).toContainText('Front')
})
test('Independent equipment edits, presets and clear a single group', async ({ page: p }) => {
  await p.locator('aside button').nth(6).click()
  for (const name of ['Window tint', 'Calipers', 'Trim', 'Exhaust', 'Mirrors', 'Roof'])
    await pick(p.getByRole('combobox', { name, exact: true }), '1')
  await p.getByRole('button', { name: 'Calipers color' }).click()
  await p.getByLabel('HEX', { exact: true }).fill('#cc0000')
  await p.getByText('Apply color').click()
  await p.getByRole('button', { name: 'Trim color' }).click()
  await p.getByLabel('HEX', { exact: true }).fill('#cc55ff')
  await p.getByText('Apply color').click()
  await p.getByRole('button', { name: 'Roof color' }).click()
  await p.getByLabel('HEX', { exact: true }).fill('#33bb22')
  await p.getByText('Apply color').click()
  await p.locator('aside button').nth(2).click()
  await pick(p.getByLabel('Tires', { exact: true }), '2')
  await pick(p.getByLabel('Brake discs'), '0')
  await p.locator('aside button').nth(3).click()
  await pick(p.getByLabel('Hood', { exact: true }), '0')
  await pick(p.getByLabel('Grille'), '1')
  await expect(p.locator('.chip')).toHaveCount(10)
  await p.locator('.generate .primary').click()
  for (const value of [
    'Trim: Satin in #CC55FF',
    '#CC0000',
    '#33BB22',
    'Vented',
    'Vertical slats',
    'All-terrain',
    'Drilled',
  ])
    await expect(p.locator('.instructions')).toContainText(value)
  await p.keyboard.press('Escape')
  await p.getByTitle('Reset settings').click()
  await expect(p.locator('.chip')).toHaveCount(8)
  await p.getByTitle('Remove Calipers').click()
  await expect(p.locator('.chip')).toHaveCount(7)
})
test('Web ChatGPT presents manual transfer without collecting credentials', async ({ page: p }) => {
  await p.getByTitle('Emerald Green', { exact: true }).click()
  await p.locator('.connect').click()
  await p.locator('.providers').getByText('OpenAI', { exact: true }).click()
  await expect(p.locator('.settings')).toContainText('billed separately')
  await p.locator('.providers').getByText('ChatGPT', { exact: true }).click()
  await expect(p.locator('.settings input[type=password]')).toHaveCount(0)
  await p.getByText('Prepare transfer').click()
  await expect(p.getByText('Import result')).toBeVisible()
})
test('Multi-view renders require approval and cache a successful angle before an error', async ({
  page: p,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  test.setTimeout(90000)
  const calls: any[] = []
  await p.route('**/api/edit', async (r) => {
    calls.push(r.request().postDataJSON())
    if (calls.length === 3) return r.fulfill({ status: 403 })
    await r.fulfill({ json: { image: '/gt3.webp' } })
  })
  await load(p)
  await p.locator('.connect').click()
  await p.getByText('OpenAI', { exact: true }).click()
  await p.locator('input[type=password]').fill('test-only')
  await p.getByText('Use this connection').click()
  await p.getByTitle('Emerald Green', { exact: true }).click()
  await p.locator('.generate .primary').click({ timeout: 20000 })
  await p.locator('.autoPreview input').uncheck()
  await p.getByText('Send & generate').click()
  await expect(p.locator('.strip .chosen')).toHaveText('Emerald Green', { timeout: 12000 })
  await p.locator('.openViews').click()
  await p.locator('.syncOpen').click()
  await p.locator('.viewGrid button').first().click()
  await p.locator('.viewGrid button').last().click()
  expect(calls.length).toBe(1)
  await p.getByText('Generate views · 2').click()
  await expect(p.locator('.viewsPanel [role=alert]')).toContainText('Render failed', { timeout: 36000 })
  expect(calls.length).toBe(3)
  expect(calls[1].images.length).toBe(2)
  expect(calls[1].images[0] !== calls[0].images[0]).toBeTruthy()
  expect(calls[1].prompt).toContain('approved build')
  await expect(p.locator('.viewGrid button').first()).toBeDisabled()
  await p.locator('.viewBar button').first().click()
  await p.locator('.showOpen').click()
  await p.locator('.showFrame').press('ArrowRight')
  await expect(p.locator('.showFrame small')).toContainText('Emerald Green')
  await p.getByText('Before', { exact: true }).click()
  await expect(p.locator('.showFrame small')).toContainText('Original')
})
test('Mobile showroom exports a playable local video and imports frames without a provider', async ({
  page: p,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  await p.setViewportSize({ width: 375, height: 812 })
  await load(p)
  await p.locator('.openViews').click()
  await p.locator('.showOpen').click()
  await p.getByText('Export video').click()
  await p.getByText('9:16').click()
  const download = p.waitForEvent('download')
  await p.getByText('Save video').click()
  const movie = await download
  const buffer = await readFile(await movie.path())
  expect(buffer.byteLength).toBeGreaterThan(20000)
  await p.keyboard.press('Escape')
  const name = movie.suggestedFilename()
  await p
    .locator('input[type=file]')
    .first()
    .setInputFiles({ name, mimeType: 'video/' + name.split('.').pop(), buffer })
  await expect(p.locator('.importSet button')).toHaveCount(8, { timeout: 17000 })
  await expect(p.locator('.importPreview img')).toHaveAttribute('src', /^data:image/)
})
test('Project and views accept multiple batches, clipboard images and drops without switching projects', async ({
  page: p,
}) => {
  const send = async (method: 'paste' | 'drop', count = 1) =>
    p.locator('.modal').evaluate(
      async (el, { method, count }) => {
        const data = new DataTransfer()
        const blob = await (await fetch('/silver.webp')).blob()
        for (let i = 0; i < count; i++)
          data.items.add(new File([blob], 'car' + i + '.webp', { type: blob.type }))
        const fire = (type: string) => {
          const e = new Event(type, { bubbles: true, cancelable: true })
          Object.defineProperty(e, method === 'paste' ? 'clipboardData' : 'dataTransfer', {
            value: data,
          })
          return el.dispatchEvent(e)
        }
        if (method === 'drop') fire('dragover')
        return fire(method)
      },
      { method, count },
    )
  await expect(p.locator('.studioActions button')).toHaveText(['Style Studio', 'Garage', 'Shop'])
  await p.getByRole('button', { name: 'New project' }).click()
  await p.locator('input[type=file]').first().setInputFiles(photos[0])
  await p.getByLabel('Project name').fill('Three angles')
  await send('paste')
  await expect(p.locator('.importSet button')).toHaveCount(2, { timeout: 10000 })
  const picker = p.waitForEvent('filechooser')
  await p.locator('.addMore').click()
  await (await picker).setFiles(photos[1])
  await expect(p.locator('.importSet button')).toHaveCount(3)
  await send('drop')
  await expect(p.locator('.importSet button')).toHaveCount(4)
  await p.locator('.removeSelected').click()
  await expect(p.locator('.importSet button')).toHaveCount(3)
  await expect(p.getByLabel('Project name')).toHaveValue('Three angles')
  await p.getByText('Use originals', { exact: true }).click()
  const compare = p.locator('.compareView')
  await expect(compare).toBeDisabled()
  await expect(p.locator('.openViews')).toContainText('1/3')
  await p.getByTitle('Emerald Green', { exact: true }).click()
  await p.locator('.openViews').click()
  await send('drop', 2)
  await expect(p.locator('.viewBar')).toContainText('5/12', { timeout: 10000 })
  await send('paste')
  await expect(p.locator('.viewBar')).toContainText('6/12', { timeout: 10000 })
  await send('drop', 7)
  await expect(p.locator('.viewsPanel [role=alert]')).toBeVisible()
  await p.keyboard.press('Escape')
  await expect(p.locator('.openViews')).toContainText('1/6')
  await expect(p.locator('.chips')).toContainText('Emerald Green')
  await expect(p.locator('.title span')).toHaveText('Three angles')
})

test('Private garage automatically prepares only exterior photos and Compare stays put', async ({
  page: p,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  test.setTimeout(80000)
  const requests: string[] = []
  await p.route('**/assets/car.worker-*.js', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: `self.onmessage=({data})=>{
 if(Array.isArray(data))return self.postMessage([0,0.99,0])
 for(let i=0;i<data.width*data.height;i++)data.data[i*4+3]=i%data.width>80&&i%data.width<400&&i/data.width>90&&i/data.width<250?255:0
 self.postMessage(data)
 }`,
    }),
  )
  await p.route('**/api/edit', async (r) => {
    requests.push(r.request().postDataJSON().prompt)
    await r.fulfill({ json: { image: '/gt3.webp' } })
  })
  await p.locator('.bar .upload').click()
  await p.locator('input[type=file]').first().setInputFiles(photos)
  await expect(p.locator('.importSet .insideTag')).toHaveCount(1)
  await p.locator('.importFlow .primary.grow').click()
  await p.locator('.providers').getByText('OpenAI', { exact: true }).click()
  await p.locator('input[type=password]').fill('test-only')
  await p.getByText('Use this connection').click()
  await expect(p.locator('.importSet button')).toHaveCount(3)
  expect(requests).toHaveLength(0)
  await p.getByText('Create & render · 2').click()
  await expect(p.locator('.modal')).toHaveCount(0, { timeout: 25000 })
  expect(requests).toHaveLength(2)
  expect(requests.every((x) => x.includes('premium private garage'))).toBeTruthy()
  await expect(p.locator('.strip .chosen')).toHaveText('Private garage')
  const next = p.locator('.viewSwitch button').last()
  const before = await next.boundingBox()
  await expect(p.locator('.compareView')).toBeEnabled()
  await next.click()
  await expect(p.locator('.strip .chosen')).toHaveText('Original')
  await expect(p.locator('.compareView')).toBeDisabled()
  expect(await next.boundingBox()).toEqual(before)
  await next.click()
  await expect(p.locator('.strip .chosen')).toHaveText('Private garage')
  await p.locator('.save[aria-busy=false]').waitFor()
  await p.reload()
  await expect(p.locator('.strip .chosen')).toHaveText('Private garage')
  expect(requests).toHaveLength(2)
})
