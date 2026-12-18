import { resize } from './images'

export async function detect(src: string) {
  const input = await resize(src, 513)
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
    ctx.putImageData(result, 0, 0)
    return input
  } finally {
    window.clearTimeout(timeout)
    worker.terminate()
  }
}
