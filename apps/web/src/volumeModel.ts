import { detect } from './detect'

type Shot = { image: ImageData; left: number; top: number; w: number; h: number }
type Point = [number, number, number, number, number, number]
async function shot(src: string): Promise<Shot> {
  const mask = await detect(src, 321)
  const { width: w, height: h } = mask
  const image = mask.getContext('2d')!.getImageData(0, 0, w, h)
  const data = image.data
  let left = w,
    top = h,
    right = 0,
    bottom = 0
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (data[4 * (y * w + x) + 3] === 0) continue
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x)
      bottom = Math.max(bottom, y)
    }
  if (right - left < 48 || bottom - top < 30) throw Error()
  return { image, left, top, w: right - left + 1, h: bottom - top + 1 }
}
function pixel(s: Shot, x: number, y: number) {
  return (
    4 *
    ((s.top + Math.min(s.h - 1, Math.floor(y * s.h))) * s.image.width +
      s.left +
      Math.min(s.w - 1, Math.floor(x * s.w)))
  )
}
// Two orthographic silhouettes define a visual hull. Missing sides are symmetric estimates.
export async function reconstruct(a: string, b: string, noseLeft: boolean, signal: AbortSignal) {
  const front = await shot(a)
  signal.throwIfAborted()
  const side = await shot(b)
  signal.throwIfAborted()
  const h = 88,
    w = Math.round((h * front.w) / front.h),
    d = Math.round((h * side.w) / side.h)
  if (w < 32 || w > 169 || d < 157 || d > 418 || d <= w * 1.28) throw Error('angle')
  const cells = new Uint8Array(w * h * d)
  const at = (x: number, y: number, z: number) => x + w * (y + h * z)
  const inside = (x: number, y: number, z: number) =>
    x >= 0 && y >= 0 && z >= 0 && x < w && y < h && z < d && cells[at(x, y, z)]
  const profile = (z: number, y: number) =>
    pixel(side, noseLeft ? 1 - (z + 0.5) / d : (z + 0.5) / d, (y + 0.5) / h)
  const face = (x: number, y: number) => pixel(front, (x + 0.5) / w, (y + 0.5) / h)
  for (let y = 0; y < h; y++)
    for (let z = 0; z < d; z++) {
      if (!side.image.data[profile(z, y) + 3]) continue
      for (let x = 0; x < w; x++) if (front.image.data[face(x, y) + 3]) cells[at(x, y, z)] = 1
    }
  // Outer surface normals from the local occupancy gradient. A neutral clay finish
  // avoids projecting a headlight or a license plate onto an unseen surface.
  const normals: Array<[number, number, number]> = []
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++)
      for (let k = -3; k <= 3; k++) {
        const r = i * i + j * j + k * k
        if (r > 0 && r <= 10) normals.push([i, j, k])
      }
  const points: Point[] = []
  for (let z = 0; z < d; z++)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!inside(x, y, z)) continue
        const end = !inside(x, y, z + 1) || !inside(x, y, z - 1)
        const edge = !inside(x - 1, y, z) || !inside(x + 1, y, z)
        const roof = !inside(x, y - 1, z)
        if (!end && !edge && !roof && inside(x, y + 1, z)) continue
        let a = 0,
          b = 0,
          c = 0
        for (const [i, j, k] of normals)
          if (inside(x + i, y + j, z + k)) {
            a -= i
            b -= j
            c -= k
          }
        const length = Math.hypot(a, b, c) || 1
        points.push([x - w / 2, y - h / 2, z - d / 2, a / length, b / length, c / length])
      }
  if (points.length < 500) throw Error()
  return { points, size: Math.hypot(w, d) }
}
export type Hull = Awaited<ReturnType<typeof reconstruct>>
// Depth-test the samples, so rotation reveals the actual carved surface.
export function drawHull(c: HTMLCanvasElement, hull: Hull, angle: number, tilt: number) {
  const g = c.getContext('2d')!,
    { width: w, height: h } = c
  const frame = g.createImageData(w, h),
    depth = new Float32Array(w * h).fill(-Infinity)
  const cos = Math.cos(angle),
    sin = Math.sin(angle),
    up = Math.sin(tilt),
    down = Math.cos(tilt)
  const k = Math.min((w * 0.87) / hull.size, (h * 0.9) / (88 + hull.size * Math.abs(up))),
    r = Math.ceil(k * 0.72)
  for (const [x, y, z, nx, ny, nz] of hull.points) {
    const q = x * sin + z * cos
    const u = Math.round(w / 2 + k * (x * cos - z * sin)),
      v = Math.round(h / 2 + k * (y * down + q * up)),
      d = q * down - y * up
    const light = nx * sin + nz * cos
    const brightness = Math.max(
      0,
      (nz * sin - nx * cos) * 0.4 - (ny * down + light * up) * 0.77 + (light * down - ny * up) * 0.42,
    )
    const grey = 57 + brightness * 151 + Math.pow(brightness, 10) * 30 - y * 0.26
    for (let j = v - r; j <= v + r; j++)
      for (let i = u - r; i <= u + r; i++) {
        if (i < 0 || i >= w || j < 0 || j >= h) continue
        const n = j * w + i
        if (depth[n] >= d) continue
        depth[n] = d
        frame.data[4 * n] = grey * 0.93
        frame.data[4 * n + 1] = grey
        frame.data[4 * n + 2] = grey * 1.09
        frame.data[4 * n + 3] = 255
      }
  }
  g.putImageData(frame, 0, 0)
}
