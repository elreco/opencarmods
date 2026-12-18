import { translation } from '../../../packages/core/alignment.mjs'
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
    (id.slice(4, 8) === 'ftyp' &&
      ['avif', 'heic', 'heix', 'hevc', 'hevx', 'mif1'].includes(id.slice(8, 12)))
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
export type Stroke = {
  polygon?: boolean
  rect?: boolean
  points: [number, number][]
  width: number
  erase: boolean
}
export function drawMask(c: HTMLCanvasElement, lines: Stroke[], base?: HTMLCanvasElement) {
  const g = c.getContext('2d')!
  g.clearRect(0, 0, c.width, c.height)
  if (base) g.drawImage(base, 0, 0, c.width, c.height)
  for (const line of lines) {
    g.globalCompositeOperation = line.erase ? 'destination-out' : 'source-over'
    if (line.polygon) {
      g.beginPath()
      for (const [x, y] of line.points) g.lineTo(x * c.width, y * c.height)
      g.closePath()
      g.fillStyle = '#53cbff'
      g.fill()
      continue
    }
    if (line.rect) {
      const [[x, y], [a, b] = [x, y]] = line.points
      g.fillStyle = '#53cbff'
      g.fillRect(x * c.width, y * c.height, (a - x) * c.width, (b - y) * c.height)
      continue
    }
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.strokeStyle = '#53cbff'
    g.lineWidth = line.width * c.width
    g.beginPath()
    const [x, y] = line.points[0]
    g.moveTo(x * c.width - 0.01, y * c.height)
    for (const [a, b] of line.points) g.lineTo(a * c.width, b * c.height)
    g.stroke()
  }
  g.globalCompositeOperation = 'source-over'
}
export function hasSelection(lines: Stroke[]) {
  // Avoid a paid edit when an eraser has removed the entire selection.
  const mask = maskFor(canvas(512, 512), lines)
  const pixels = mask.getContext('2d')!.getImageData(0, 0, mask.width, mask.height).data
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) return true
  return false
}
function maskFor(c: HTMLCanvasElement, lines: Stroke[]) {
  const m = canvas(c.width, c.height)
  drawMask(m, lines)
  return m
}
export async function composite(src: string, edit: string, lines: Stroke[], quick = false) {
  const c = await resize(src, quick && !lines.length ? 1024 : undefined),
    g = c.getContext('2d')!,
    img = await picture(edit)
  const layer = canvas(c.width, c.height),
    ctx = layer.getContext('2d')!
  ctx.drawImage(img, 0, 0, c.width, c.height)
  if (lines.length) {
    const mask = maskFor(c, lines)
    if (!quick) {
      const { width: w, height: h } = c
      const pixels = (context: CanvasRenderingContext2D) => context.getImageData(0, 0, w, h).data
      const offset = translation(pixels(g), pixels(ctx), pixels(mask.getContext('2d')!), w, h)
      if (offset) {
        ctx.clearRect(0, 0, w, h)
        ctx.drawImage(img, -offset.dx, -offset.dy, w, h)
      }
    }
    ctx.globalCompositeOperation = 'destination-in'
    ctx.drawImage(mask, 0, 0)
  }
  g.drawImage(layer, 0, 0)
  return quick && !lines.length ? c.toDataURL('image/jpeg', 0.94) : c.toDataURL('image/png')
}
export async function redact(src: string, lines: Stroke[]) {
  const c = await resize(src)
  const layer = maskFor(c, lines)
  const ctx = layer.getContext('2d')!
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = '#131313'
  ctx.fillRect(0, 0, c.width, c.height)
  c.getContext('2d')!.drawImage(layer, 0, 0)
  return c.toDataURL('image/png')
}
