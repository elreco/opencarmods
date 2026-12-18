import { resize } from './images'

// Store only successful masks, in memory. Concurrent views can share one inference.
const cache = new Map<string, Map<number, Promise<HTMLCanvasElement>>>()
export function detect(src: string, resolution = 513) {
  let entry = cache.get(src)
  if (!entry) {
    if (cache.size >= 3) cache.delete(cache.keys().next().value!)
    entry = new Map()
    cache.set(src, entry)
  }
  const found = entry.get(resolution)
  if (found) return found
  const task = infer(src, resolution)
  entry.set(resolution, task)
  task.catch(() => entry.delete(resolution))
  return task
}
async function infer(src: string, resolution: number) {
  const input = await resize(src, resolution)
  const ctx = input.getContext('2d')!
  const worker = new Worker(new URL('./car.worker.ts', import.meta.url), { type: 'module' })
  let timeout: number | undefined
  try {
    const result = await new Promise<ImageData>((resolve, reject) => {
      const failed = () => reject(Error('Detector unavailable'))
      timeout = window.setTimeout(() => reject(Error('Detection timeout')), 22000)
      worker.onerror = failed
      worker.onmessageerror = failed
      worker.onmessage = ({ data }) => {
        if (data instanceof ImageData) resolve(data)
        else if (data === 'unavailable') failed()
        else reject(Error('Unclear outline'))
      }
      worker.postMessage(ctx.getImageData(0, 0, input.width, input.height))
    })
    keepCar(result)
    ctx.putImageData(result, 0, 0)
    return refine(src, input)
  } finally {
    window.clearTimeout(timeout)
    worker.terminate()
  }
}
async function refine(src: string, coarse: HTMLCanvasElement) {
  const fine = await resize(src, 1536)
  const ctx = fine.getContext('2d', { willReadFrequently: true })!
  const { width: w, height: h } = fine
  const photo = ctx.getImageData(0, 0, w, h)
  ctx.clearRect(0, 0, w, h)
  ctx.drawImage(coarse, 0, 0, w, h)
  const mask = ctx.getImageData(0, 0, w, h)
  const worker = new Worker(new URL('./matte.worker.ts', import.meta.url), { type: 'module' })
  let timeout: number | undefined
  try {
    const refined = await new Promise<ImageData>((resolve, reject) => {
      const fail = () => reject(Error('Edge refinement unavailable'))
      timeout = window.setTimeout(fail, 6000)
      worker.onerror = fail
      worker.onmessageerror = fail
      worker.onmessage = ({ data }) => resolve(data)
      worker.postMessage({ photo, mask }, [photo.data.buffer, mask.data.buffer])
    })
    ctx.putImageData(refined, 0, 0)
    return fine
  } finally {
    clearTimeout(timeout)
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
  if (best < w * h * 0.035) throw Error('Car too small')
  if (second > best * 0.45) throw Error('Ambiguous car')

  for (let i = 3; i < data.length; i += 4) data[i] = 0
  for (const p of car) data[p * 4 + 3] = 255
}
export async function cabinScores(sources: string[], signal: AbortSignal) {
  let worker: Worker | undefined
  let timer: number | undefined
  try {
    const inputs = await Promise.all(
      sources.map(async (src) => {
        const small = await resize(src, 448)
        const square = document.createElement('canvas')
        square.width = square.height = 224
        const g = square.getContext('2d')!
        g.imageSmoothingQuality = 'high'
        g.drawImage(small, 0, 0, 224, 224)
        return g.getImageData(0, 0, 224, 224)
      }),
    )
    signal.throwIfAborted()
    worker = new Worker(new URL('./car.worker.ts', import.meta.url), { type: 'module' })
    const classifier = worker
    let stop = () => {}
    try {
      return await new Promise<number[]>((resolve) => {
        stop = () => resolve([])
        timer = window.setTimeout(stop, 3500 + 500 * inputs.length)
        signal.addEventListener('abort', stop, { once: true })
        classifier.onerror = stop
        classifier.onmessageerror = stop
        classifier.onmessage = (e) => resolve(Array.isArray(e.data) ? e.data : [])
        classifier.postMessage(inputs)
      })
    } finally {
      signal.removeEventListener('abort', stop)
    }
  } catch {
    return []
  } finally {
    window.clearTimeout(timer)
    worker?.terminate()
  }
}
