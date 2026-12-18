import { test } from 'node:test'
import assert from 'node:assert/strict'
import { translation } from '../packages/core/alignment.mjs'

const w = 648,
  h = 420
function pixels(f) {
  const a = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      a[i] = a[i + 1] = a[i + 2] = f(x, y)
      a[i + 3] = 255
    }
  return a
}
const texture = (x, y) => (Math.imul(x * 277 + y * 53, (x ^ y) * 23 + 109) >>> 6) & 255
const base = pixels(texture)
const inside = (x, y) => x > w * 0.2 && x < w * 0.8 && y > h * 0.25 && y < h * 0.75
const mask = new Uint8ClampedArray(base.length)
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside(x, y)) mask[(y * w + x) * 4 + 3] = 255
const check = (edited, src = base) => translation(src, edited, mask, w, h)
test('masked registration recovers small shifts despite a different subject and exposure', () => {
  for (const [dx, dy] of [
    [1, 0],
    [-2, 3],
    [4, -5],
    [0, -3],
  ]) {
    assert.deepEqual(check(pixels((x, y) => (inside(x, y) ? 0 : texture(x - dx, y - dy) * 0.8 + 20))), {
      dx,
      dy,
    })
  }
})
test('no correction for stationary backgrounds, stance edits, zoom, parallax or large movement', () => {
  assert.equal(check(base), undefined)
  for (const change of [
    (x, y) => texture(x, y + (inside(x, y) ? 4 : 0)),
    (x, y) => texture(x + (x < w / 2 ? 3 : -3), y),
    (x, y) => texture(Math.round(x * 1.04), Math.round(y * 1.04)),
    (x, y) => texture(x + 14, y),
  ])
    assert.equal(check(pixels(change)), undefined)
})
test('ambiguous, sparse or textureless matches do not move the image', () => {
  for (const f of [() => 120, (x, y) => ((x + y) % 4) * 60, (x, y) => (x < 110 ? texture(x, y) : 0)]) {
    assert.equal(
      check(
        pixels((x, y) => f(x - 3, y + 1)),
        pixels(f),
      ),
      undefined,
    )
  }
})
