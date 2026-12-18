// A trimap limits edge refinement to a narrow strip around the semantic mask.
// Compute geodesic distance from known foreground and background separately.
// Crossing a strong color edge costs more than following the same surface.
export function refineMatte(photo, mask, width, height) {
  const size = width * height
  const radius = Math.max(3, Math.round(Math.max(width, height) / 128))
  const inside = (i) => mask[4 * i + 3] >= 128
  const distance = new Uint8Array(size).fill(radius)
  for (let i = 0; i < size; i++) {
    const a = inside(i)
    if (i % width && a !== inside(i - 1)) distance[i] = distance[i - 1] = 0
    if (i >= width && a !== inside(i - width)) distance[i] = distance[i - width] = 0
    if (i % width) distance[i] = Math.min(distance[i], distance[i - 1] + 1)
    if (i >= width) distance[i] = Math.min(distance[i], distance[i - width] + 1)
  }
  const fg = new Float32Array(size),
    bg = new Float32Array(size)
  const band = []
  for (let i = size - 1; i >= 0; i--) {
    if ((i + 1) % width) distance[i] = Math.min(distance[i], distance[i + 1] + 1)
    if (i + width < size) distance[i] = Math.min(distance[i], distance[i + width] + 1)
    if (distance[i] < radius) {
      band.push(i)
      fg[i] = bg[i] = Infinity
    } else if (mask[4 * i + 3] >= 128) bg[i] = Infinity
    else fg[i] = Infinity
  }
  function visit(i, j) {
    const a = 4 * i,
      b = 4 * j
    const delta = Math.max(
      Math.abs(photo[a] - photo[b]),
      Math.abs(photo[a + 1] - photo[b + 1]),
      Math.abs(photo[a + 2] - photo[b + 2]),
    )
    const cost = 1 + Math.min(2 * radius, (delta / 25) ** 2)
    fg[i] = Math.min(fg[i], fg[j] + cost)
    bg[i] = Math.min(bg[i], bg[j] + cost)
  }
  for (let n = 0; n < 2; n++) {
    for (let k = band.length - 1; k >= 0; k--) {
      const i = band[k]
      if (i % width) visit(i, i - 1)
      if (i >= width) visit(i, i - width)
    }
    for (const i of band) {
      if ((i + 1) % width) visit(i, i + 1)
      if (i + width < size) visit(i, i + width)
    }
  }
  // Fade back to the detector near the seeds. Thin features without an
  // interior seed (mirror stalks, spoiler supports) retain the original mask.
  const alpha = new Uint8ClampedArray(size)
  for (let i = 0; i < size; i++) alpha[i] = mask[4 * i + 3]
  for (const i of band) {
    if (!Number.isFinite(fg[i] + bg[i])) continue
    const prior = (alpha[i] / 255 - 0.5) * 2
    const bias = (prior * distance[i] ** 2 * 2) / radius
    const confidence = (bg[i] - fg[i] + bias) / Math.max(3, (bg[i] + fg[i]) * 0.16)
    alpha[i] = 255 * (0.5 + confidence / 2)
  }
  // Regularize the contour in a small Gaussian neighborhood. This removes
  // jagged cuts caused by texture, while retaining the edge evidence above.
  const extent = Math.max(2, Math.round(radius * 0.85))
  const weights = Array.from({ length: extent + 1 }, (_, x) => Math.exp(-2 * (x / extent) ** 2))
  const smooth = alpha.slice()
  for (const i of band) {
    const x = i % width,
      y = Math.floor(i / width)
    let sum = 0,
      total = 0
    for (let dy = Math.max(-y, -extent); dy <= Math.min(height - 1 - y, extent); dy++) {
      for (let dx = Math.max(-x, -extent); dx <= Math.min(width - 1 - x, extent); dx++) {
        const w = weights[Math.abs(dx)] * weights[Math.abs(dy)]
        sum += w * alpha[i + dy * width + dx]
        total += w
      }
    }
    const value = (0.85 * sum) / total + 0.15 * alpha[i]
    smooth[i] = 128 + (value - 128) * 2.5
  }
  // Subpixel transition, without softening the entire object.
  for (const i of band) {
    const x = i % width
    if (!x || x === width - 1 || i < width || i + width >= size) continue
    mask[4 * i + 3] = Math.round(
      (4 * smooth[i] + smooth[i - 1] + smooth[i + 1] + smooth[i - width] + smooth[i + width]) / 8,
    )
  }
  return mask
}
// Background replacement differs from paint. In a narrow band where the
// segmenter can include the former surroundings, use the generated edge.
// Move the transition inward only, so the old background cannot bleed out.
export function sceneAlpha(data, w, h) {
  const n = w * h
  const depth = new Uint8Array(n)
  const radius = Math.max(3, Math.round(Math.max(w, h) * 0.024))
  for (let i = 0; i < n; i++) {
    if (data[i * 4 + 3] < 128) continue
    depth[i] = Math.min(radius, i % w ? depth[i - 1] + 1 : radius, i >= w ? depth[i - w] + 1 : radius)
  }
  for (let i = n - 1; i >= 0; i--) {
    if (!depth[i]) {
      data[i * 4 + 3] = 0
      continue
    }
    const d = (depth[i] = Math.min(
      depth[i],
      (i + 1) % w ? depth[i + 1] + 1 : radius,
      i + w < n ? depth[i + w] + 1 : radius,
    ))
    const x = Math.max(0, (d / radius - 0.42) / 0.58)
    data[i * 4 + 3] = Math.round(255 * x * x * (3 - 2 * x))
  }
}
