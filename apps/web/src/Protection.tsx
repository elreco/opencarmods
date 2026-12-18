import { demoShapes } from './demoShapes'
import * as Menu from '@radix-ui/react-dropdown-menu'
import { Brush, PanelTop, ArrowLeftRight, ChevronDown } from 'lucide-react'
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
  roof: number[]
}
type Zone =
  | 'body'
  | 'stance'
  | 'glass'
  | 'lights'
  | 'hood'
  | 'roof'
  | 'wing'
  | 'splitter'
  | 'diffuser'
  | 'sides'
  | 'front'
  | 'rear'
  | 'bumper'
  | 'arches'
const kits: Zone[] = ['arches', 'wing', 'splitter', 'sides', 'diffuser', 'bumper']
const parts: Record<number, Zone> = {
  1: 'arches',
  2: 'front',
  3: 'rear',
  4: 'wing',
  5: 'sides',
  6: 'diffuser',
  7: 'lights',
  8: 'lights',
  9: 'glass',
  10: 'hood',
  11: 'front',
  12: 'diffuser',
  13: 'body',
}

// A silhouette gives us the extent and perspective of the car, not labels for its parts.
// Estimate generous bands along the car floor, leaving room for new geometry.
function silhouette(mask: HTMLCanvasElement): Shape {
  const { width: w, height: h } = mask
  const data = mask.getContext('2d')!.getImageData(0, 0, w, h).data
  const floor = Array<number>(w).fill(-1)
  const roof = Array<number>(w).fill(h)
  for (let k = 0; k < w * h; k++) {
    if (!data[k * 4 + 3]) continue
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
  return {
    left: left / w,
    right: right / w,
    top: top / h,
    bottom: bottom / h,
    rear,
    floor: smooth,
    roof: roof.map((n) => n / h),
  }
}

function region(s: Shape, zone: Zone, flip: boolean): Stroke {
  const clip = (n: number) => Math.max(0, Math.min(1, n))
  const w = s.right - s.left,
    h = s.bottom - s.top
  const point = (x: number, y: number): [number, number] => [clip(s.left + x * w), clip(s.top + y * h)]
  const rear = flip && s.rear !== 'center' ? (s.rear === 'right' ? 'left' : 'right') : s.rear
  if (zone === 'glass' || zone === 'roof' || zone === 'lights' || zone === 'hood') {
    const [a, b] = { glass: [-0.04, 0.55], roof: [-0.1, 0.26], lights: [0.2, 0.82], hood: [0.1, 0.64] }[
      zone
    ]
    return { width: 0, rect: true, erase: false, points: [point(-0.04, a), point(1.04, b)] }
  }
  if (zone === 'body' || zone === 'stance') {
    const top: [number, number][] = [],
      lower: [number, number][] = []
    const margin = zone === 'body' ? 0.035 : 0.28
    for (let i = -1; i <= 61; i++) {
      const x = clip(s.left + (w * i) / 60)
      const k = Math.round(x * s.roof.length)
      const r = Math.ceil(w * s.roof.length * 0.042)
      const ceiling = Math.min(...s.roof.slice(Math.max(0, k - r), k + r + 1))
      const ground = s.floor[Math.min(s.floor.length - 1, k)]
      top.push([x, clip(ceiling - h * margin)])
      lower.push([x, clip(ground + h * (zone === 'body' ? 0.035 : 0.16))])
    }
    return { width: 0, polygon: true, erase: false, points: [...top, ...lower.reverse()] }
  }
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

function plan({ mods, parts: refs, inspiration }: Draft) {
  const zones: Zone[] = []
  for (const key of Object.keys(mods)) {
    if (key === '2') zones.push('arches')
    else if (key === '3') zones.push(kits[mods[3].option ?? 0])
    else if (key === '4') zones.push('stance')
    else if (key === '5') zones.push(mods[5].option === 5 ? 'bumper' : 'lights')
    else if (key === '6')
      zones.push(
        (['glass', 'arches', 'body', 'diffuser', 'glass', 'roof'] as Zone[])[mods[6].option ?? 2],
      )
    else if (+key >= 9)
      zones.push(
        (
          [
            'glass',
            'arches',
            'body',
            'diffuser',
            'glass',
            'roof',
            'arches',
            'arches',
            'hood',
            'front',
          ] as Zone[]
        )[+key - 9],
      )
    else zones.push('body')
  }
  for (const i of inspiration?.features ?? [])
    zones.push((['body', 'body', 'arches', 'stance', 'stance', 'stance'] as Zone[])[i])
  for (const ref of refs) {
    zones.push(parts[ref.target] ?? 'stance')
  }
  return [...new Set(zones)].sort().join(',')
}

type Areas = NonNullable<Project['vehicle']>['protectedAreas']
export function exclusions(areas: Areas): Stroke[] {
  return (areas ?? []).map(({ x, y, w, h }) => ({
    rect: true,
    width: 0,
    erase: true,
    points: [
      [x, y],
      [Math.min(1, x + w), Math.min(1, y + h)],
    ],
  }))
}
function automatic(shape: Shape, key: string, flipped: boolean, areas: Areas) {
  return [...(key.split(',') as Zone[]).map((z) => region(shape, z, flipped)), ...exclusions(areas)]
}
export async function batchAreas(src: string, areas: Areas) {
  const shape = Object.hasOwn(demoShapes, src)
    ? demoShapes[src as keyof typeof demoShapes]
    : silhouette(await (await import('./detect')).detect(src, 321))
  return (draft: Draft) => automatic(shape, plan(draft), false, areas)
}
export function useProtection(src: string, draft: Draft, areas?: Areas) {
  const recipe = plan(draft)
  const preset = Object.hasOwn(demoShapes, src) ? demoShapes[src as keyof typeof demoShapes] : undefined
  const manual = !!draft.lines.length
  const enabled = !!recipe && !manual && !draft.unrestricted
  const [result, setResult] = useState<{ src: string; shape?: Shape }>()
  const cache = useRef<{ src: string; task: Promise<Shape> } | null>(null)
  useEffect(() => {
    if (!enabled || preset || result?.src === src) return
    let active = true
    const timer = setTimeout(() => {
      if (cache.current?.src !== src)
        cache.current = {
          src,
          task: import('./detect').then((m) => m.detect(src, 321)).then(silhouette),
        }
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
  }, [enabled, src, result, preset])
  const shape = enabled ? (preset ?? (result?.src === src ? result.shape : undefined)) : undefined
  const lines = useMemo(
    () => (shape ? automatic(shape, recipe, !!draft.flipSide, areas) : draft.lines),
    [shape, recipe, draft.lines, draft.flipSide, areas],
  )
  const pending = enabled && !preset && result?.src !== src
  return {
    lines,
    flipped: () => (shape ? automatic(shape, recipe, !draft.flipSide, areas) : lines),
    manual,
    pending,
    automatic: !!shape,
    available: !!recipe,
    failed: enabled && !shape && !pending,
    canFlip:
      !!shape &&
      shape.rear !== 'center' &&
      recipe
        .split(',')
        .some((z) => ['sides', 'front', 'rear', 'splitter', 'diffuser', 'wing'].includes(z)),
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
  const label = pending
    ? t('Locating the car…', 'Repérage de la voiture…')
    : automatic
      ? t('Auto protection', 'Protection auto')
      : manual
        ? t('Custom area', 'Zone manuelle')
        : failed
          ? t('Check the area', 'Zone à vérifier')
          : t('Full image', 'Image entière')
  const controls = (
    <Menu.Root>
      <Menu.Trigger
        aria-label={review ? t('Adjust', 'Ajuster') : label}
        title={label}
        className={review ? 'adjustArea' : 'glass protectionTrigger ' + (lines.length ? 'sel' : '')}
      >
        {review ? (
          <>
            {t('Adjust', 'Ajuster')}
            <ChevronDown />
          </>
        ) : (
          <>
            {pending ? <LoaderCircle className="rotor" /> : failed ? <ShieldAlert /> : <LockKeyhole />}
            <span>
              {automatic
                ? t('Auto', 'Auto')
                : manual
                  ? t('Custom', 'Manuel')
                  : pending
                    ? t('Locating…', 'Repérage…')
                    : t('Full image', 'Image entière')}
            </span>
          </>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="versionMenu areaMenu" side="top" sideOffset={6} collisionPadding={8}>
          {available && !automatic && !pending && !failed && (
            <Menu.Item onSelect={reset}>
              <LockKeyhole />
              {t('Auto protection', 'Protection auto')}
            </Menu.Item>
          )}
          {canFlip && (
            <Menu.Item onSelect={flip}>
              <ArrowLeftRight />
              {t('Flip side', 'Inverser')}
            </Menu.Item>
          )}
          <Menu.Item onSelect={edit}>
            <Brush />
            {t('Edit area', 'Zone à modifier')}
          </Menu.Item>
          {(pending || automatic || manual) && (
            <Menu.Item onSelect={disable}>
              <PanelTop />
              {t('Full image', 'Image entière')}
            </Menu.Item>
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
  if (!review) return controls
  return (
    <div className="protection checkArea">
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
      {controls}
    </div>
  )
}
