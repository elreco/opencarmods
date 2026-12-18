// Estimate a single translation in source pixels. Only the protected area may
// supply evidence. Never warp a car or infer motion from the requested edits.
const radius = 12
const step = 2
const samples = ((2 * radius) / step) ** 2

function luminance(pixels, p) {
  const i = p * 4
  return (pixels[i] * 77 + pixels[i + 1] * 150 + pixels[i + 2] * 29) / 256
}

// Minimum eigenvalue of the gradient structure tensor. A straight edge
// constrains only one axis, so prefer a patch with texture on both axes.
function texture(src, mask, w, center) {
  let xx = 0,
    xy = 0,
    yy = 0
  for (let y = -radius; y < radius; y += step) {
    for (let x = -radius; x < radius; x += step) {
      const p = center + y * w + x
      if (mask[p * 4 + 3] || src[p * 4 + 3] !== 255) return 0
      const a = luminance(src, p + 1) - luminance(src, p - 1)
      const b = luminance(src, p + w) - luminance(src, p - w)
      xx += a * a
      xy += a * b
      yy += b * b
    }
  }
  return (xx + yy - Math.hypot(xx - yy, 2 * xy)) / (2 * samples)
}

function match(src, edit, w, center, limit) {
  const template = new Float64Array(samples)
  let sum = 0,
    n = 0,
    variance = 0
  for (let y = -radius; y < radius; y += step)
    for (let x = -radius; x < radius; x += step) {
      const value = luminance(src, center + y * w + x)
      sum += value
      template[n++] = value
    }
  for (let i = 0; i < samples; i++) {
    template[i] -= sum / samples
    variance += template[i] ** 2
  }
  if (variance < samples * 64) return
  // Zero-mean normalized cross-correlation tolerates brightness and contrast changes.
  let best = -1,
    zero = 0,
    dx = 0,
    dy = 0
  const scores = []
  for (let j = -limit; j <= limit; j++)
    for (let i = -limit; i <= limit; i++) {
      const offset = center + j * w + i
      let total = 0,
        squares = 0,
        dot = 0,
        k = 0
      for (let y = -radius; y < radius; y += step)
        for (let x = -radius; x < radius; x += step) {
          const value = luminance(edit, offset + y * w + x)
          total += value
          squares += value * value
          dot += template[k++] * value
        }
      const norm = squares - (total * total) / samples
      const score = norm > samples * 16 ? dot / Math.sqrt(variance * norm) : 0
      scores.push({ i, j, score })
      if (!i && !j) zero = score
      if (score > best) {
        best = score
        dx = i
        dy = j
      }
    }
  if (best < 0.92 || Math.max(Math.abs(dx), Math.abs(dy)) === limit) return
  if (scores.some((s) => Math.max(Math.abs(s.i - dx), Math.abs(s.j - dy)) > 1 && s.score > best - 0.035))
    return
  return { dx, dy, gain: best - zero }
}

export function translation(src, edit, mask, w, h) {
  const limit = Math.min(9, Math.floor(Math.min(w, h) / 64))
  const margin = radius + limit
  if (limit < 3 || [src, edit, mask].some((a) => a.length !== w * h * 4)) return
  const votes = []
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 6; col++) {
      let strongest = 36,
        point
      for (let y = margin + Math.floor((row * h) / 4); y < ((row + 1) * h) / 4 - margin; y += radius)
        for (let x = margin + Math.floor((col * w) / 6); x < ((col + 1) * w) / 6 - margin; x += radius) {
          const score = texture(src, mask, w, y * w + x)
          if (score > strongest) {
            strongest = score
            point = { x, y }
          }
        }
      if (!point) continue
      const result = match(src, edit, w, point.y * w + point.x, limit)
      if (result) votes.push({ ...result, ...point, col, row })
    }
  // Require spatially distributed, independent agreement, including votes
  // for zero motion in the denominator. Reject parallax or conflicting shifts.
  for (const { dx, dy } of votes) {
    if (!dx && !dy) continue
    const inliers = votes.filter((v) => v.dx === dx && v.dy === dy && v.gain >= 0.02)
    if (inliers.length < 6 || inliers.length < votes.length * 0.8) continue
    const span = (key) =>
      Math.max(...inliers.map((v) => v[key])) - Math.min(...inliers.map((v) => v[key]))
    if (span('x') < w * 0.4 || span('y') < h * 0.4 || new Set(inliers.map((v) => v.col)).size < 3)
      continue
    return { dx, dy }
  }
}
