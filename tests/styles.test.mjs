import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { pack, preset } from '../packages/core/styles.mjs'
test('Bundled styles and community submissions have valid controls and local art', () => {
  const looks = JSON.parse(readFileSync('apps/web/src/styles.json', 'utf8'))
  assert.equal(looks.length, 9)
  for (const s of looks) preset.parse(s)
  for (const f of readdirSync('apps/web/src/community').filter((s) => s.endsWith('.json')))
    pack.parse(JSON.parse(readFileSync('apps/web/src/community/' + f, 'utf8')))
  for (const invalid of [
    { mods: { 8: { option: 1 } } },
    { mods: { 2: { option: 338 } } },
    { thumbnail: 'https://remote.test/s' },
    { apiKey: 'blocked' },
  ])
    assert.throws(() => preset.parse({ ...looks[0], ...invalid }))
})
