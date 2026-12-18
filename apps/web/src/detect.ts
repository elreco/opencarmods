import { resize } from './images'

export async function detect(src: string, resolution = 513) {
  const input = await resize(src, resolution)
  const ctx = input.getContext('2d')!
  const worker = new Worker(new URL('./car.worker.ts', import.meta.url), { type: 'module' })
  let timeout: number | undefined
  try {
    const result = await new Promise<ImageData>((resolve, reject) => {
      const failed = () => reject(Error('No reliable car cutout'))
      timeout = window.setTimeout(failed, 16000)
      worker.onerror = failed
      worker.onmessageerror = failed
      worker.onmessage = ({ data }) => (data ? resolve(data) : failed())
      worker.postMessage(ctx.getImageData(0, 0, input.width, input.height))
    })
    keepCar(result)
    ctx.putImageData(result, 0, 0)
    return input
  } finally {
    window.clearTimeout(timeout)
    worker.terminate()
  }
}
function keepCar({ width: w, height: h, data }: ImageData) {
  // Use the largest connected vehicle. Refuse ambiguous photos with two similar cars.
  const visited = new Uint8Array(w * h),
    queue = new Int32Array(w * h)
  let best = 0,
    second = 0,
    car = new Int32Array(0)
  for (let i = 0; i < visited.length; i++) {
    if (visited[i] || !data[i * 4 + 3]) continue
    let size = 1
    queue[0] = i
    visited[i] = 1
    const visit = (p: number) => {
      if (!visited[p] && data[p * 4 + 3]) {
        queue[size++] = p
        visited[p] = 1
      }
    }
    for (let n = 0; n < size; n++) {
      const k = queue[n],
        x = k % w
      if (x) visit(k - 1)
      if (x < w - 1) visit(k + 1)
      if (k >= w) visit(k - w)
      if (k < w * (h - 1)) visit(k + w)
    }
    if (size > best) {
      second = best
      best = size
      car = queue.slice(0, size)
    } else second = Math.max(second, size)
  }
  if (best < w * h * 0.035 || second > best * 0.45) throw Error('Ambiguous car')

  for (let i = 3; i < data.length; i += 4) data[i] = 0
  for (const p of car) data[p * 4 + 3] = 255
}
