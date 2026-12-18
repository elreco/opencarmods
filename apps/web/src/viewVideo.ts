import { signature, brandMark } from './branding'
import { canvas, resize } from './images'

export const isMovie = (f: File) => f.type.startsWith('video/') || /\.(mp4|mov|webm)$/i.test(f.name)
export async function extractViews(file: File, room: number, signal: AbortSignal) {
  if (room < 2 || file.size > 250_000_000) throw Error('movie')
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  const url = URL.createObjectURL(file)
  function event(name: string) {
    return new Promise<void>((ok, fail) => {
      signal.throwIfAborted()
      const timeout = window.setTimeout(failed, 12000)
      function clean() {
        clearTimeout(timeout)
        video.removeEventListener(name, ready)
        video.removeEventListener('error', failed)
        signal.removeEventListener('abort', failed)
      }
      function ready() {
        clean()
        ok()
      }
      function failed() {
        clean()
        fail(Error('movie'))
      }
      video.addEventListener(name, ready)
      video.addEventListener('error', failed)
      signal.addEventListener('abort', failed)
    })
  }
  try {
    const ready = event('loadedmetadata')
    video.src = url
    await ready
    if (
      !Number.isFinite(video.duration) ||
      video.duration < 2 ||
      video.duration > 120 ||
      !video.videoWidth ||
      video.videoWidth * video.videoHeight > 34000000
    )
      throw Error('movie')
    const scale = Math.min(1, 1800 / Math.max(video.videoWidth, video.videoHeight))
    const c = canvas(Math.round(video.videoWidth * scale), Math.round(video.videoHeight * scale))
    const count = Math.min(8, room),
      shots: string[] = []
    for (let i = 0; i < count; i++) {
      signal.throwIfAborted()
      const sought = event('seeked')
      video.currentTime = ((i + 0.02) * video.duration) / count
      await sought
      c.getContext('2d')!.drawImage(video, 0, 0, c.width, c.height)
      shots.push(c.toDataURL('image/webp', 0.93))
    }
    signal.throwIfAborted()
    return shots
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}
export function videoMime() {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return
  return ['video/mp4;codecs=avc1.42E01F', 'video/webm;codecs=vp8', 'video/mp4', 'video/webm'].find((t) =>
    MediaRecorder.isTypeSupported(t),
  )
}
export async function makeClip(
  images: string[],
  portrait: boolean,
  signal: AbortSignal,
  progress: (v: number) => void,
  signed: boolean,
) {
  const mark = signed ? await brandMark() : undefined
  const mime = videoMime()
  if (!mime) throw Error('Unsupported')
  const frames: HTMLCanvasElement[] = []
  for (const img of images) {
    signal.throwIfAborted()
    frames.push(await resize(img, 1280))
  }
  const c = canvas(portrait ? 720 : 1280, portrait ? 1280 : 720),
    ctx = c.getContext('2d')!
  function draw(f: HTMLCanvasElement, alpha: number) {
    const k = Math.min(c.width / f.width, c.height / f.height)
    ctx.globalAlpha = alpha
    ctx.fillStyle = '#0c0d0f'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(
      f,
      (c.width - f.width * k) / 2,
      (c.height - f.height * k) / 2,
      f.width * k,
      f.height * k,
    )
    ctx.globalAlpha = 1
  }
  signal.throwIfAborted()
  draw(frames[0], 1)
  if (mark) signature(ctx, mark)
  const stream = c.captureStream(24)
  try {
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5_000_000 })
    const chunks: Blob[] = []
    return await new Promise<Blob>((resolve, reject) => {
      let timer = 0,
        ended = false
      const stop = (fail = false) => {
        if (ended) return
        ended = true
        clearTimeout(timer)
        signal.removeEventListener('abort', cancel)
        document.removeEventListener('visibilitychange', hidden)
        if (recorder.state !== 'inactive') recorder.stop()
        if (fail) reject(Error('Interrupted'))
      }
      function cancel() {
        stop(true)
      }
      function hidden() {
        if (document.hidden) cancel()
      }
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      recorder.onerror = cancel
      recorder.onstop = () =>
        chunks.length
          ? resolve(new Blob(chunks, { type: mime.split(';')[0] }))
          : reject(Error('Empty movie'))
      recorder.start()
      signal.addEventListener('abort', cancel, { once: true })
      document.addEventListener('visibilitychange', hidden)
      const start = performance.now(),
        duration = frames.length * 1250
      function tick() {
        if (ended) return
        const elapsed = performance.now() - start
        if (elapsed >= duration) {
          stop()
          return
        }
        const position = elapsed / 1250,
          i = Math.floor(position)
        draw(frames[i], 1)
        const mix = Math.max(0, (position - i - 0.8) * 5)
        if (mix > 0) draw(frames[(i + 1) % frames.length], mix * mix * (3 - 2 * mix))
        if (mark) signature(ctx, mark)
        progress(Math.floor((100 * elapsed) / duration))
        timer = window.setTimeout(tick, 1000 / 24)
      }
      tick()
    })
  } finally {
    stream.getTracks().forEach((track) => track.stop())
  }
}
