import { _electron } from 'playwright'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
const app = await _electron.launch({
  executablePath: resolve('apps/desktop/dist/OpenCarMods/OpenCarMods.exe'),
  args: [],
  env: {
    ...process.env,
    OCM_SMOKE: '1',
    OCM_USER_DATA: await mkdtemp(resolve(tmpdir(), 'studio-test-')),
  },
  timeout: 24000,
})
try {
  const p = await app.firstWindow()
  p.setDefaultTimeout(20000)
  p.on('pageerror', (e) => console.log(e.message.slice(0, 200)))
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 100))
  })
  for (let i = 0; i < 2; i++) {
    await p.locator('main[aria-busy=false]').waitFor()
    assert.equal(p.url(), 'ocm://studio/')
    assert.deepEqual(
      await p.evaluate(() => [
        !!window.openCarMods,
        window.isSecureContext,
        typeof crypto.subtle,
        typeof require,
      ]),
      [true, true, 'object', 'undefined'],
    )
    console.log('Selected provider', await p.locator('.connect').innerText())
    if (!i) await p.reload()
  }
  await p.locator('.bar .upload').click()
  await p.locator('input[type=file]').first().setInputFiles('apps/web/public/gt3.webp')
  await p.getByText(/^(Use photo|Utiliser la photo)$/).click()
  await p.locator('.picture img').first().waitFor()
  await p.locator('aside button').nth(3).click()
  await p.getByText(/^(Rear wing|Aileron arrière)$/).click()
  await p.locator('.protectionTrigger.sel').waitFor()
  console.log('Auto protection ready')
  assert.equal(
    await p.evaluate(() =>
      window.openCarMods.edit({}).then(
        () => true,
        () => false,
      ),
    ),
    false,
  )
} finally {
  await app.close()
}
