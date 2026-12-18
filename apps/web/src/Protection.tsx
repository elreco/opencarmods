import { useEffect, useMemo, useRef, useState } from 'react'
import { LockKeyhole, LoaderCircle, ShieldAlert } from 'lucide-react'
import { canvas, drawMask, picture, type Stroke } from './images'
import type { Project } from './storage'
import type { Translate } from './options'
import './protection.css'

type Draft = NonNullable<Project['draft']>
type Shape = {
  left: number
  right: number
  top: number
  bottom: number
  rear: 'left' | 'right' | 'center'
  floor: number[]
}
type Zone = 'wing' | 'splitter' | 'diffuser' | 'sides' | 'front' | 'rear' | 'bumper' | 'arches'
const kits: Zone[] = ['arches', 'wing', 'splitter', 'sides', 'diffuser', 'bumper']
const parts: Record<number, Zone> = {
  1: 'arches',
  2: 'front',
  3: 'rear',
  4: 'wing',
  5: 'sides',
  6: 'diffuser',
  12: 'diffuser',
}

// A silhouette gives us the extent and perspective of the car, not labels for its parts.
// Estimate generous bands along the car floor, leaving room for new geometry.
function silhouette(mask: HTMLCanvasElement): Shape {
  const { width: w, height: h } = mask
  const data = mask.getContext('2d')!.getImageData(0, 0, w, h).data
  const floor = Array<number>(w).fill(-1)
  const roof = Array<number>(w).fill(h)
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
  for (const k of car) {
    const x = k % w,
      y = Math.floor(k / w)
    floor[x] = Math.max(floor[x], y)
    roof[x] = Math.min(roof[x], y)
  }
  const left = floor.findIndex((n) => n >= 0),
    right = w - 1 - [...floor].reverse().findIndex((n) => n >= 0)
  const top = Math.min(...roof),
    bottom = Math.max(...floor),
    height = bottom - top,
    width = right - left
  if (width < 0.24 * w || height < 0.16 * h) throw Error('Car too small')
  const high = roof.flatMap((y, x) => (y <= top + height * 0.21 ? [x] : []))
  const bias = (high[Math.floor(high.length / 2)] - left) / width
  const rear =
    width / height < 1.38 || Math.abs(bias - 0.5) < 0.055 ? 'center' : bias > 0.5 ? 'right' : 'left'
  const smooth = floor.map((_, x) => {
    const r = Math.ceil(width * 0.07)
    return Math.max(...floor.slice(Math.max(0, x - r), x + r + 1)) / h
  })
  return { left: left / w, right: right / w, top: top / h, bottom: bottom / h, rear, floor: smooth }
}

function region(s: Shape, zone: Zone, flip: boolean): Stroke {
  const clip = (n: number) => Math.max(0, Math.min(1, n))
  const w = s.right - s.left,
    h = s.bottom - s.top
  const point = (x: number, y: number): [number, number] => [clip(s.left + x * w), clip(s.top + y * h)]
  const rear = flip && s.rear !== 'center' ? (s.rear === 'right' ? 'left' : 'right') : s.rear
  if (zone === 'wing') {
    const x0 = rear === 'right' ? 0.64 : -0.1,
      x1 = rear === 'left' ? 0.36 : 1.1
    return { width: 0, rect: true, erase: false, points: [point(x0, -0.22), point(x1, 0.49)] }
  }
  const depth = {
    splitter: 0.29,
    diffuser: 0.37,
    sides: 0.29,
    front: 0.53,
    rear: 0.52,
    bumper: 0.53,
    arches: 0.66,
  }[zone]
  let start = -0.075,
    end = 1.075
  if (rear !== 'center') {
    if (zone === 'sides') {
      start = 0.36
      end = 0.93
    } else if (zone === 'splitter' || zone === 'front') end = 0.62
    else if (zone === 'diffuser' || zone === 'rear') start = 0.38
    if (rear === 'left') [start, end] = [1 - end, 1 - start]
  }
  const edge: [number, number][] = [],
    bottom: [number, number][] = []
  for (let i = 0; i <= 40; i++) {
    const u = start + ((end - start) * i) / 40,
      x = clip(s.left + w * u)
    const k = Math.round((s.left + w * Math.max(0.07, Math.min(0.93, u))) * s.floor.length)
    const ground = Math.max(s.bottom - h * 0.24, s.floor[k] ?? 0)
    edge.push([x, clip(ground - h * depth)])
    bottom.push([x, clip(ground + h * 0.125)])
  }
  return { polygon: true, width: 0, points: [...edge, ...bottom.reverse()], erase: false }
}

function plan({ mods, parts: refs }: Draft) {
  const zones: Zone[] = []
  for (const key of Object.keys(mods)) {
    if (key === '2') zones.push('arches')
    else if (key === '3') zones.push(kits[mods[3].option ?? 0])
    else return ''
  }
  for (const ref of refs) {
    if (!parts[ref.target]) return ''
    zones.push(parts[ref.target])
  }
  return [...new Set(zones)].sort().join(',')
}

export function useProtection(src: string, draft: Draft) {
  const recipe = plan(draft)
  const manual = !!draft.lines.length
  const enabled = !!recipe && !manual && !draft.unrestricted
  const [result, setResult] = useState<{ src: string; shape?: Shape }>()
  const cache = useRef<{ src: string; task: Promise<Shape> } | null>(null)
  useEffect(() => {
    if (!enabled || result?.src === src) return
    let active = true
    const timer = setTimeout(() => {
      if (cache.current?.src !== src)
        cache.current = { src, task: import('./detect').then((m) => m.detect(src)).then(silhouette) }
      cache.current.task.then(
        (shape) => {
          if (active) setResult({ src, shape })
        },
        () => {
          if (active) setResult({ src })
        },
      )
    }, 120)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [enabled, src, result])
  const shape = enabled && result?.src === src ? result.shape : undefined
  const lines = useMemo(
    () =>
      shape ? (recipe.split(',') as Zone[]).map((z) => region(shape, z, !!draft.flipSide)) : draft.lines,
    [shape, recipe, draft.lines, draft.flipSide],
  )
  const pending = enabled && result?.src !== src
  return {
    lines,
    flipped: () =>
      shape ? (recipe.split(',') as Zone[]).map((z) => region(shape, z, !draft.flipSide)) : lines,
    manual,
    pending,
    automatic: !!shape,
    available: !!recipe,
    failed: enabled && !shape && !pending,
    canFlip:
      !!shape &&
      shape.rear !== 'center' &&
      recipe.split(',').some((z) => z !== 'arches' && z !== 'bumper'),
  }
}

export function Protection({
  src,
  t,
  area,
  edit,
  reset,
  disable,
  flip,
  review = false,
}: {
  src: string
  t: Translate
  area: ReturnType<typeof useProtection>
  edit: () => void
  reset: () => void
  disable: () => void
  flip: () => void
  review?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { lines, manual, pending, automatic, available, failed, canFlip } = area
  useEffect(() => {
    const c = ref.current
    if (!c || !lines.length) return
    let stale = false
    picture(src)
      .then((img) => {
        if (stale) return
        c.width = 480
        c.height = Math.max(1, Math.min(960, Math.round((c.width * img.height) / img.width)))
        const ctx = c.getContext('2d')!
        ctx.drawImage(img, 0, 0, c.width, c.height)
        const overlay = canvas(c.width, c.height)
        drawMask(overlay, lines)
        ctx.globalAlpha = 0.55
        ctx.drawImage(overlay, 0, 0)
      })
      .catch(() => {})
    return () => {
      stale = true
    }
  }, [lines, src])
  return (
    <div className={'protection' + (review ? ' checkArea' : '')}>
      <div className="areaInfo">
        {lines.length > 0 && (
          <canvas ref={ref} aria-label={t('Editable area in blue', 'Zone modifiable en bleu')} />
        )}
        <div>
          <b>
            {pending ? <LoaderCircle className="rotor" /> : failed ? <ShieldAlert /> : <LockKeyhole />}
            {pending
              ? t('Locating the car…', 'Repérage de la voiture…')
              : automatic
                ? t('Auto protection', 'Protection auto')
                : manual
                  ? t('Custom area', 'Zone manuelle')
                  : failed
                    ? t('Check the area', 'Zone à vérifier')
                    : t('Full image', 'Image entière')}
          </b>
          <small>
            {pending
              ? t('On this device, no credits used.', 'Sur cet appareil, sans crédits.')
              : automatic
                ? t('Estimated area. Only blue can change.', 'Zone estimée. Seul le bleu peut changer.')
                : manual
                  ? t('Everything outside the blue area is locked.', 'Tout est verrouillé hors du bleu.')
                  : failed
                    ? t(
                        'No reliable cutout. The entire image can change.',
                        'Détourage incertain. Toute la photo peut changer.',
                      )
                    : t('The entire image can change.', 'Toute la photo peut changer.')}
          </small>
        </div>
      </div>
      <div className="areaActions">
        {!pending && (
          <button onClick={edit}>
            {lines.length ? t('Adjust', 'Ajuster') : t('Select area', 'Choisir une zone')}
          </button>
        )}
        {canFlip && <button onClick={flip}>{t('Flip side', 'Inverser')}</button>}
        {!review && available && !pending && !automatic && !failed && (
          <button onClick={reset}>{t('Auto', 'Auto')}</button>
        )}
        {!review && (pending || automatic || manual) && (
          <button onClick={disable}>{t('Full image', 'Image entière')}</button>
        )}
      </div>
    </div>
  )
}
