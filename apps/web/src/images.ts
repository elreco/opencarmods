export function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
export async function picture(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  if (!img.width || img.width * img.height > 55000000) throw Error('Image size')
  return img
}
export async function resize(src: string, max = 2400) {
  const img = await picture(src),
    ratio = Math.min(1, max / Math.max(img.width, img.height))
  const c = canvas(Math.round(img.width * ratio), Math.round(img.height * ratio))
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return c
}
export async function readPhoto(file: File, max = 2400) {
  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  const id = String.fromCharCode(...header)
  const valid =
    id.startsWith('\xff\xd8\xff') ||
    id.startsWith('\x89PNG\r\n\x1a\n') ||
    (id.startsWith('RIFF') && id.slice(8, 12) === 'WEBP') ||
    id.slice(4, 12) === 'ftypavif'
  if (!valid || file.size > 25_000_000) throw Error('Photo')
  const url = URL.createObjectURL(file)
  try {
    return (await resize(url, max)).toDataURL('image/webp', 0.94)
  } finally {
    URL.revokeObjectURL(url)
  }
}
export function save(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
export async function exported(src: string, base: string | undefined, type: string) {
  const c = await resize(src)
  const g = c.getContext('2d')!
  if (base) {
    const original = await picture(base)
    g.drawImage(original, 0, 0, original.width / 2, original.height, 0, 0, c.width / 2, c.height)
    g.fillStyle = 'white'
    g.fillRect(c.width / 2 - 1, 0, 2, c.height)
  }
  return new Promise<Blob>((ok, no) => c.toBlob((blob) => (blob ? ok(blob) : no()), type, 0.96))
}
export type Stroke = { points: [number, number][]; width: number; erase: boolean }
export function drawMask(c: HTMLCanvasElement, lines: Stroke[]) {
  const g = c.getContext('2d')!
  g.clearRect(0, 0, c.width, c.height)
  for (const line of lines) {
    g.globalCompositeOperation = line.erase ? 'destination-out' : 'source-over'
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.strokeStyle = '#edff48'
    g.lineWidth = line.width * c.width
    g.beginPath()
    const [x, y] = line.points[0]
    g.moveTo(x * c.width - 0.01, y * c.height)
    for (const [a, b] of line.points) g.lineTo(a * c.width, b * c.height)
    g.stroke()
  }
  g.globalCompositeOperation = 'source-over'
}
export function maskFor(c: HTMLCanvasElement, lines: Stroke[]) {
  const m = canvas(c.width, c.height)
  drawMask(m, lines)
  return m
}
export async function composite(src: string, edit: string, lines: Stroke[]) {
  const c = await resize(src),
    g = c.getContext('2d')!,
    img = await picture(edit)
  const layer = canvas(c.width, c.height),
    ctx = layer.getContext('2d')!
  ctx.drawImage(img, 0, 0, c.width, c.height)
  if (lines.length) {
    ctx.globalCompositeOperation = 'destination-in'
    ctx.drawImage(maskFor(c, lines), 0, 0)
  }
  g.drawImage(layer, 0, 0)
  return c.toDataURL('image/png')
}
export async function local(src: string, lines: Stroke[], hex: string, finish: number, hide = false) {
  const c = await resize(src),
    g = c.getContext('2d')!,
    pixels = g.getImageData(0, 0, c.width, c.height)
  const m = lines.length
    ? maskFor(c, lines).getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    : null
  const data = pixels.data
  const target = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const clamp = (n: number) => Math.max(0, Math.min(1, n))
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i],
      b = data[i + 2],
      green = data[i + 1]
    // Automatic color key only for the orange body in the bundled demo.
    const alpha = m
      ? m[i + 3] / 255
      : clamp((r - b - 25) / 65) *
        clamp((r - green - 15) / 42) *
        clamp((i / (4 * c.width * c.height) - 0.255) * 100) *
        clamp((0.75 - i / (4 * c.width * c.height)) * 65)
    if (!alpha) continue
    let value = m ? (0.3 * r + 0.59 * green + 0.11 * b) / 145 : (r + green * 0.18) / 262
    let shine = clamp((value - 0.83) * 1.6) * (1 - (finish === 2 ? 0.8 : finish === 3 ? 0.5 : 0))
    if (finish === 2) value = 0.28 + value * 0.56
    if (finish === 1) value = value ** 1.25
    for (let k = 0; k < 3; k++) {
      let paint = target[k] * value + (255 - target[k]) * shine
      if (finish === 4) paint += (k === 2 ? 65 : 12) * value
      if (finish === 5) paint = 255 * clamp((value - 0.42) * 2)
      data[i + k] = data[i + k] * (1 - alpha) + alpha * (hide ? 19 : paint)
    }
  }
  g.putImageData(pixels, 0, 0)
  return c.toDataURL('image/png')
}
