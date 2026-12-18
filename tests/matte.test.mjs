import test from 'node:test'
import assert from 'node:assert/strict'
import { refineMatte, sceneAlpha } from '../packages/core/matte.mjs'

test('Refinement follows a contrasting body edge without changing known foreground or background', () => {
  const w = 256,
    h = 144
  const photo = new Uint8ClampedArray(w * h * 4)
  const mask = photo.slice()
  for (let i = 0; i < w * h; i++) {
    photo[4 * i] = i % w >= 80 ? 240 : 30
    mask[4 * i + 3] = i % w >= 79 ? 255 : 0
  }
  refineMatte(photo, mask, w, h)
  const at = (x) => mask[(w * 72 + x) * 4 + 3]
  assert.equal(at(70), 0)
  assert.ok(at(79) < 128)
  assert.ok(at(80) > 128)
  assert.equal(at(90), 255)
})
test('Scene blending removes a narrow fringe inside the outline and keeps the core opaque', () => {
  const w = 600,
    h = 400
  const mask = new Uint8ClampedArray(w * h * 4)
  for (let y = 70; y < 340; y++) for (let x = 50; x < 550; x++) mask[(y * w + x) * 4 + 3] = 255
  sceneAlpha(mask, w, h)
  const at = (x) => mask[(w * 200 + x) * 4 + 3]
  assert.equal(at(49), 0)
  assert.equal(at(53), 0)
  assert.ok(at(59) > 0 && at(59) < 255)
  assert.equal(at(65), 255)
  assert.equal(at(300), 255)
  assert.equal(at(549), 0)
})
