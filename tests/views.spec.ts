import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { pick, createLocalProject } from './pick'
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
  await createLocalProject(p)
  await expect(p.locator('.openViews')).toContainText('1/3')
}
test('View histories, guide, local garage and project roundtrip', async ({ page: p }) => {
  await load(p)
  await p.getByRole('button', { name: 'Emerald Green', exact: true }).click()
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
  await p.getByRole('button', { name: 'Move earlier', exact: true }).last().click()
  await expect(p.getByLabel('Angle 3')).toHaveText('Front')
  await p.getByRole('button', { name: 'Delete view', exact: true }).last().click()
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
  await p.getByRole('button', { name: 'Reset settings', exact: true }).click()
  await expect(p.locator('.chip')).toHaveCount(8)
  await p.getByRole('button', { name: 'Remove Calipers', exact: true }).click()
  await expect(p.locator('.chip')).toHaveCount(7)
})
test('Web ChatGPT presents manual transfer without collecting credentials', async ({ page: p }) => {
  await p.getByRole('button', { name: 'Emerald Green', exact: true }).click()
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
  await p.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await p.locator('.inspectRender').click({ timeout: 20000 })
  await p.locator('.autoPreview input').uncheck()
  await p.getByText('Send & generate').click()
  await expect(p.locator('.strip .chosen')).toHaveText('Emerald Green', { timeout: 12000 })
  await p.locator('.syncShortcut').click()
  await p.getByText('Select all', { exact: true }).click()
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
  await p.locator('input[type=file]').first().setInputFiles(photos[2])
  await p.getByLabel('Project name').fill('Three angles')
  await p.locator('.identifyUpload').click()
  await p.keyboard.press('Escape')
  await expect(p.getByLabel('Project name')).toHaveValue('Three angles')
  await send('paste')
  await expect(p.locator('.importSet button')).toHaveCount(2, { timeout: 10000 })
  const thumbs = p.locator('.importSet button')
  await expect(thumbs.nth(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(p.locator('.importPreview img')).toHaveAttribute(
    'src',
    (await thumbs.nth(1).locator('img').getAttribute('src'))!,
  )
  const type = p.locator('.viewTypeRow .choice')
  await expect(type).toHaveText('Exterior')
  await pick(type, 'interior')
  await expect(p.locator('.viewTypeRow')).toContainText('Photo 2')
  await expect(type).toHaveText('Interior')
  await expect(thumbs.first().locator('.insideTag')).toHaveCount(0)
  await expect(thumbs.nth(1).locator('.insideTag')).toHaveCount(1)
  await expect(p.locator('.renderCount')).toContainText('2 views')
  const picker = p.waitForEvent('filechooser')
  await p.locator('.addMore').click()
  await (await picker).setFiles(photos[1])
  await expect(p.locator('.importSet button')).toHaveCount(3)
  await send('drop')
  await expect(p.locator('.importSet button')).toHaveCount(4, { timeout: 15000 })
  await p.locator('.removeSelected').click()
  await expect(p.locator('.importSet button')).toHaveCount(3)
  await thumbs.first().click()
  await expect(p.getByLabel('Project name')).toHaveValue('Three angles')
  await createLocalProject(p)
  const compare = p.locator('.compareView')
  await expect(compare).toBeDisabled()
  await expect(p.locator('.openViews')).toContainText('1/3')
  await p.getByRole('button', { name: 'Emerald Green', exact: true }).click()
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

test('Private garage automatically prepares exteriors and interiors and Compare stays put', async ({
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
  await expect(p.locator('.importSet .outsideTag')).toHaveCount(3)
  await p.locator('.importSet button').nth(1).click()
  await pick(p.locator('.viewTypeRow .choice'), 'interior')
  await p.locator('.importSet button').first().click()
  await expect(p.locator('.importSet .insideTag')).toHaveCount(1)
  await p.locator('.importFlow .primary.grow').click()
  await p.locator('.providers').getByText('OpenAI', { exact: true }).click()
  await p.locator('input[type=password]').fill('test-only')
  await p.getByText('Use this connection').click()
  await expect(p.locator('.importSet button')).toHaveCount(3)
  expect(requests).toHaveLength(0)
  await p.getByText('Create & render · 3').click()
  await expect(p.locator('.modal')).toHaveCount(0, { timeout: 25000 })
  await expect(p.locator('.previewProcess')).toHaveCount(0, { timeout: 25000 })
  expect(requests).toHaveLength(3)
  expect(
    requests.every(
      (x) =>
        x.includes('premium private garage') &&
        x.includes('no floor reflections') &&
        (x.includes('Relight') || x.includes('interior photograph')),
    ),
  ).toBeTruthy()
  await expect(p.locator('.strip .chosen')).toHaveText('Private garage')
  const next = p.locator('.viewSwitch button').last()
  const before = await next.boundingBox()
  await expect(p.locator('.compareView')).toBeEnabled()
  await next.click()
  expect(requests[1]).toContain('open doors')
  await expect(p.locator('.strip .chosen')).toHaveText('Private garage')
  await expect(p.locator('.compareView')).toBeEnabled()
  expect(await next.boundingBox()).toEqual(before)
  await next.click()
  await expect(p.locator('.strip .chosen')).toHaveText('Private garage')
  await p.locator('.save[aria-busy=false]').waitFor()
  await p.reload()
  await expect(p.locator('.strip .chosen')).toHaveText('Private garage')
  expect(requests).toHaveLength(3)
})
test('A cabin-only project can change its background without an exterior outline', async ({
  page: p,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  const prompts: string[] = []
  await p.route('**/api/edit', (r) => {
    prompts.push(r.request().postDataJSON().prompt)
    return r.fulfill({ json: { image: '/gt3.webp' } })
  })
  await p.locator('.bar .upload').click()
  await p.locator('input[type=file]').first().setInputFiles(photos[0])
  await pick(p.locator('.viewTypeRow .choice'), 'interior')
  await expect(p.locator('.renderCount')).toContainText('1 view')
  await createLocalProject(p)
  await p.locator('.connect').click()
  await p.locator('.providers').getByText('OpenAI', { exact: true }).click()
  await p.locator('input[type=password]').fill('test-only')
  await p.getByText('Use this connection').click()
  await p.locator('.strip .chosen').click({ button: 'right' })
  await p.getByText('Change background', { exact: true }).click()
  await expect(p.locator('.scenePhoto canvas')).toHaveCount(0)
  await p.getByText('Generate background', { exact: true }).click()
  await expect(p.locator('.strip .chosen')).toHaveText('Private garage')
  expect(prompts).toHaveLength(1)
  expect(prompts[0]).toContain('interior photograph')
})
test('A finished garage render opens directly even without a local car outline', async ({
  page: p,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  let calls = 0
  await p.route('**/assets/car.worker-*.js', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: `self.onmessage=({data})=>{
       self.postMessage(null)
  }`,
    }),
  )
  await p.route('**/api/edit', async (r) => {
    calls++
    await r.fulfill({ json: { image: '/gt3.webp' } })
  })
  await p.locator('.bar .upload').click()
  await p.locator('input[type=file]').first().setInputFiles(photos[0])
  await p.locator('.importFlow .primary.grow').click()
  await p.locator('.providers').getByText('OpenAI', { exact: true }).click()
  await p.locator('input[type=password]').fill('test-only')
  await p.getByText('Use this connection').click()
  await p.getByText('Create & render · 1').click()
  await expect(p.locator('.modal')).toHaveCount(0, { timeout: 20000 })
  await expect(p.locator('.previewProcess')).toHaveCount(0, { timeout: 25000 })
  await expect(p.locator('.strip .chosen')).toHaveText('Private garage')
  await p.locator('.strip').getByText('Original').click()
  await expect(p.locator('.strip .chosen')).toHaveText('Original')
  await expect(p.locator('.modes')).toHaveCount(0)
  await p.locator('.strip').getByText('Private garage').click()
  await expect(p.locator('.strip .chosen')).toHaveText('Private garage')
  expect(calls).toBe(1)
})
test('The cabin tab opens a missing view state and switches photos without reclassifying the exterior', async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 375, height: 812 })
  let calls = 0
  await p.route('**/api/edit', (r) => {
    calls++
    return r.abort()
  })
  await p.locator('.bar .upload').click()
  await p.locator('input[type=file]').first().setInputFiles(photos[0])
  await createLocalProject(p)
  await p.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  const tabs = p.locator('.eyebrow .photoType')
  const inside = tabs.getByRole('button', { name: 'Interior' })
  const outside = tabs.getByRole('button', { name: 'Exterior' })
  await inside.click()
  await expect(p.locator('.missingView')).toContainText('No interior photos yet')
  await expect(p.locator('.missingView .captureMissing')).toBeVisible()
  await p.keyboard.press('Escape')
  await expect(outside).toHaveAttribute('aria-pressed', 'true')
  await expect(p.locator('.chips')).toContainText('Emerald Green')
  await inside.click()
  await p.locator('.viewsPanel input[multiple]').setInputFiles(photos[1])
  await expect(inside).toHaveAttribute('aria-pressed', 'true', { timeout: 15000 })
  await expect(p.locator('.openViews')).toContainText('2/2')
  await expect(p.locator('.materialGrid')).toBeVisible()
  await outside.click()
  await expect(p.locator('.openViews')).toContainText('1/2')
  await expect(p.locator('.chips')).toContainText('Emerald Green')
  await inside.click()
  await expect(p.locator('.openViews')).toContainText('2/2')
  expect(calls).toBe(0)
})
test('Saved product settings follow synchronized photos and stay out of pending edits', async ({
  page: p,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  test.setTimeout(80000)
  let calls = 0
  let release!: () => void
  const gate = new Promise<void>((r) => {
    release = r
  })
  await p.route('**/assets/car.worker-*.js', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: `self.onmessage=({data})=>{
 for(let i=0;i<data.width*data.height;i++)data.data[i*4+3]=i%data.width>80&&i%data.width<400&&i/data.width>90&&i/data.width<250?255:0
 self.postMessage(data)
 }`,
    }),
  )
  await p.route('**/api/edit', async (r) => {
    calls++
    if (calls === 2) await gate
    await r.fulfill({ json: { image: '/gt3.webp' } })
  })
  await load(p)
  await p.locator('.connect').click()
  await p.getByText('OpenAI', { exact: true }).click()
  await p.locator('input[type=password]').fill('test-only')
  await p.getByText('Use this connection').click()
  await p.locator('.listLink').click()
  const shop = p.locator('.partsStudio')
  await pick(shop.getByLabel('Brand', { exact: true }), '3M')
  await shop.locator('.productCard').first().click()
  await shop.getByText('Try on my car').click()
  await p.locator('.autoToggle').click()
  await p.locator('.saveAndSync').click({ timeout: 20000 })
  await expect(p.locator('.viewSource')).toContainText('3M')
  await p.keyboard.press('Escape')
  await expect(p.locator('.installedParts')).toContainText('3M')
  await expect(p.locator('.chip')).toHaveCount(0)
  await p.getByLabel('Next view', { exact: true }).click()
  await expect(p.locator('.installedParts')).toHaveCount(0)
  await p.locator('.syncShortcut').click()
  await p.locator('.lookSources button').first().click()
  await expect(p.locator('.viewGrid button[aria-pressed=true]')).toHaveCount(1)
  expect(calls).toBe(1)
  await p.getByText('Generate views · 1').click()
  await expect.poll(() => calls, { timeout: 15000 }).toBe(2)
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await expect(p.locator('.stage .previewState')).toContainText('1/1')
  await expect(p.locator('.stage .previewState button')).toBeEnabled()
  release()
  await expect(p.locator('.stage .previewProcess')).toHaveCount(0, { timeout: 15000 })
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await expect(p.locator('.openViews')).toContainText('2/3')
  await expect(p.locator('.installedParts')).toContainText('3M')
  await expect(p.locator('.chip')).toHaveCount(0)
  expect(calls).toBe(2)
})
test('Public examples compare existing images without a provider and never replace the garage', async ({
  page: p,
}) => {
  let calls = 0
  await p.route('**/api/edit', (r) => {
    calls++
    return r.abort()
  })
  for (const id of ['m4', '911']) {
    await p.goto('/?demo=' + id)
    await expect(p.locator('.stage.comparing')).toBeVisible()
    await p.locator('.compareView').click()
    if (id === 'm4') {
      await expect(p.locator('.openViews')).toContainText('1/3')
      await p.locator('.viewSwitch button').last().click()
      await expect(p.locator('.strip .chosen')).toHaveText('Miami Teal · Bronze')
    }
    await p.locator('.save[aria-busy=false]').waitFor()
  }
  await p.locator('.bar .save').click()
  await expect(p.locator('.cars .car')).toHaveCount(3)
  expect(calls).toBe(0)
})
test('Legacy garage selections recover once without changing drafts or deliberate choices', async ({
  page: p,
}) => {
  await p.locator('.save[aria-busy=false]').waitFor()
  await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('OpenCarMods')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    const v = {
      index: 0,
      versions: [
        { name: 'Original', image: '/silver.webp' },
        { name: 'Private garage', image: '/gt3.webp', sceneId: 1, sourceIndex: 0 },
      ],
    }
    const tx = db.transaction('projects', 'readwrite')
    tx.objectStore('projects').put({
      ...v,
      format: 1,
      updated: Date.now(),
      favorite: false,
      id: 'legacy',
      title: 'Legacy',
      defaultScene: 1,
      others: [v, { ...v, draft: { mods: {}, parts: [], lines: [], unrestricted: true } }],
    })
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
    localStorage.setItem('current', 'legacy')
  })
  await p.reload()
  const chosen = p.locator('.strip .chosen'),
    next = p.locator('.viewSwitch button').last()
  await expect(chosen).toHaveText('Private garage')
  await next.click()
  await expect(chosen).toHaveText('Private garage')
  await p.locator('.strip').getByText('Original').click()
  await p.locator('.save[aria-busy=false]').waitFor()
  await p.reload()
  await expect(p.locator('.openViews')).toContainText('2/3')
  await expect(chosen).toHaveText('Original')
  await next.click()
  await expect(chosen).toHaveText('Original')
})
test('Four views stay in sync during fullscreen navigation with separate drafts', async ({
  page: p,
}) => {
  test.skip(p.context().browser()?.browserType().name() !== 'chromium')
  const renders = [
    '/demo/three-quarter-after.jpg',
    '/demo/rear-after.jpg',
    '/demo/front-after.jpg',
    '/gt3.webp',
  ]
  let sent = 0
  await p.route('**/assets/car.worker-*.js', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: 'self.onmessage=()=>self.postMessage(null)',
    }),
  )
  await p.route('**/api/edit', (r) => r.fulfill({ json: { image: renders[sent++] } }))
  await p.locator('.bar .upload').click()
  await p
    .locator('input[type=file]')
    .first()
    .setInputFiles([
      'docs/demo/three-quarter-before.jpg',
      'docs/demo/rear-before.jpg',
      'docs/demo/front-before.jpg',
      'docs/demo/front-after.jpg',
    ])
  await p.locator('.importSet button').nth(3).click()
  await pick(p.locator('.viewTypeRow .choice'), 'interior')
  await p.locator('.importSet button').first().click()
  await p.locator('.importFlow .primary.grow').click()
  await p.locator('.providers').getByText('OpenAI', { exact: true }).click()
  await p.locator('input[type=password]').fill('test-only')
  await p.getByText('Use this connection').click()
  await p.getByText('Create & render · 4').click()
  await expect(p.locator('.modal')).toHaveCount(0, { timeout: 20000 })
  await expect(p.locator('.previewProcess')).toHaveCount(0, { timeout: 25000 })
  await p.getByRole('button', { name: 'Emerald Green', exact: true }).click()
  await p.getByRole('button', { name: 'Fullscreen', exact: true }).click()
  const next = p.locator('.viewSwitch button').last()
  for (let i = 1; i <= 8; i++) {
    await next.click()
    const cabin = i % 4 === 3
    await expect(p.locator('.stage.full .openViews')).toContainText((i % 4) + 1 + '/4')
    await expect(p.locator('.strip .chosen')).toHaveText('Private garage')
    await expect(p.locator('.modes')).toHaveCount(0)
    await expect(p.locator('.eyebrow .photoType [aria-pressed=true]')).toHaveText(
      cabin ? 'Interior' : 'Exterior',
    )
    await expect
      .poll(() =>
        p.evaluate(() => {
          const photo = document.querySelector<HTMLImageElement>('.picture img')!
          const thumb = document.querySelector<HTMLImageElement>('.strip .chosen img')!
          const rect = photo.getBoundingClientRect()
          return (
            photo.complete &&
            photo.src === thumb.src &&
            Math.abs(rect.width / rect.height - photo.naturalWidth / photo.naturalHeight) < 0.01
          )
        }),
      )
      .toBe(true)
  }
  await p.keyboard.press('Escape')
  await expect(p.locator('.chips')).toContainText('Emerald Green')
  expect(sent).toBe(4)
})
