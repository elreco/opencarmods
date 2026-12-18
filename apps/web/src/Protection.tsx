import { sceneAlpha } from '../../../packages/core/matte.mjs'
import { demoShapes } from './demoShapes'
import * as Menu from '@radix-ui/react-dropdown-menu'
import { Brush, PanelTop, ArrowLeftRight, ChevronDown } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { LockKeyhole, LoaderCircle, ShieldAlert } from 'lucide-react'
import { canvas, drawMask, picture, resize, type Stroke, type Matte } from './images'
import type { Project, Version } from './storage'
import type { Translate } from './options'
import './protection.css'

type Draft = NonNullable<Project['draft']>
type Shape = {
  matte?: Matte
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
  | 'flares'
const kits: Zone[] = ['flares', 'wing', 'splitter', 'sides', 'diffuser', 'bumper']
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
  const runs: number[] = [],
    edge: number[] = []
  const floor = Array<number>(w).fill(-1)
  const roof = Array<number>(w).fill(h)
  for (let k = 0; k < w * h; k++) {
    if (!data[k * 4 + 3]) continue
    if (data[k * 4 + 3] < 255) edge.push(k, data[k * 4 + 3])
    if (!k || !data[(k - 1) * 4 + 3]) runs.push(k, 1)
    else runs[runs.length - 1]++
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
    matte: { width: w, height: h, runs, edge },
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
  // A detected matte already defines the full body. A second, sampled polygon can
  // cut through steep edges and wheels. Demo silhouettes still need their polygon.
  if (zone === 'body' && s.matte)
    return {
      width: 0,
      rect: true,
      erase: false,
      points: [
        [s.left, s.top],
        [Math.min(1, s.right + 1 / s.matte.width), Math.min(1, s.bottom + 1 / s.matte.height)],
      ],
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
    flares: 0.66,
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
  if (Object.keys(mods).some((k) => +k >= 19) || inspiration?.features.some((k) => k >= 19)) return ''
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
  // Paint, glazing and wheel finishes stay inside the original silhouette. Apply geometry
  // edits after the intersection so a new spoiler or wider fender can cross that edge.
  const surfaces: Zone[] = ['body', 'roof', 'glass', 'lights', 'hood', 'arches']
  const zones = key.split(',') as Zone[]
  const fixed = zones.filter((z) => surfaces.includes(z)).map((z) => region(shape, z, flipped))
  if (fixed.length && shape.matte)
    fixed.push({ intersect: shape.matte, width: 0, points: [], erase: false })
  const geometry = zones.filter((z) => !surfaces.includes(z)).map((z) => region(shape, z, flipped))
  return [...fixed, ...geometry, ...exclusions(areas)]
}
// Do not reuse a source outline just because its aspect ratio is unchanged.
// Verify the background and visible detail on the vehicle before using a parent.
async function aligned(current: string, parent: string, shape: Shape) {
  const [a, b] = await Promise.all([resize(current, 128), resize(parent, 128)])
  if (a.width !== b.width || a.height !== b.height) return false
  const pixels = (c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
  const x = pixels(a),
    y = pixels(b)
  let inside = 0,
    outside = 0,
    sameInside = 0,
    sameOutside = 0
  for (let k = 0; k < a.width * a.height; k++) {
    const col = (k % a.width) / a.width,
      row = Math.floor(k / a.width) / a.height,
      i = k * 4
    const near =
      Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])) < 18
    if (col > shape.left && col < shape.right && row > shape.top && row < shape.bottom) {
      inside++
      if (near) sameInside++
    } else {
      outside++
      if (near) sameOutside++
    }
  }
  return outside > 0 && sameOutside / outside > 0.94 && sameInside / inside > 0.42
}
export async function sceneOutline(src: string, parent?: string) {
  const detected = await findOutline(src, parent)
  // Work on a copy: body edits still need the full detected silhouette.
  const mask = canvas(detected.width, detected.height)
  const ctx = mask.getContext('2d')!
  ctx.drawImage(detected, 0, 0)
  const { width: w, height: h } = mask
  const alpha = ctx.getImageData(0, 0, w, h)
  sceneAlpha(alpha.data, w, h)
  let core = 0
  for (let i = 3; i < alpha.data.length; i += 4) if (alpha.data[i] > 127) core++
  if (core < w * h * 0.015 || core > w * h * 0.95) throw Error('Unclear outline')
  ctx.putImageData(alpha, 0, 0)
  return mask
}
async function findOutline(src: string, parent?: string) {
  const { detect } = await import('./detect')
  try {
    return await detect(src)
  } catch (e) {
    if ((e as Error).message === 'Ambiguous car') throw e
    try {
      return await detect(src, 321)
    } catch (error) {
      if (!parent || (error as Error).message === 'Ambiguous car') throw error
      const original = await detect(parent).catch(() => detect(parent, 321))
      if (await aligned(src, parent, silhouette(original))) return original
      throw error
    }
  }
}
async function locate(src: string, parent?: string, prior?: Shape) {
  const { detect } = await import('./detect')
  try {
    return { shape: silhouette(await detect(src, 513)) }
  } catch (error) {
    if ((error as Error).message === 'Ambiguous car') throw error
    if (parent && prior && (await aligned(src, parent, prior).catch(() => false)))
      return { shape: prior, inherited: true }
    return { shape: silhouette(await detect(src, 321)) }
  }
}
function presetFor(src?: string) {
  return src && Object.hasOwn(demoShapes, src) ? demoShapes[src as keyof typeof demoShapes] : undefined
}
export async function batchAreas(src: string, areas: Areas) {
  const shape = presetFor(src) ?? (await locate(src)).shape
  return (draft: Draft) => automatic(shape, plan(draft), false, areas)
}
export function useProtection(version: Version, draft: Draft, areas?: Areas, parent?: Version) {
  const src = version.image
  const recipe = plan(draft)
  const preset = presetFor(src)
  const manual = !!draft.lines.length
  const enabled = !!recipe && !manual && !draft.unrestricted
  type Located = { shape: Shape; inherited?: boolean }
  // The automatic mask is part of the render signature. Restore the silhouette
  // synchronously with its version so an unsaved render stays visible on return.
  const [shapes] = useState(() => new WeakMap<Version, Located>())
  const [last, setLast] = useState<{ version: Version; data?: Located; reason?: string }>()
  const result = last?.version === version ? last.data : shapes.get(version)
  const failed = last?.version === version && !last.data
  const cache = useRef<{ version: Version; task: Promise<Located> } | null>(null)
  const retry = () => {
    cache.current = null
    setLast(undefined)
  }
  useEffect(() => {
    if (!enabled || preset || result || failed) return
    let active = true
    const timer = setTimeout(() => {
      if (cache.current?.version !== version) {
        const source = parent && shapes.get(parent)
        const prior = presetFor(parent?.image) ?? (source?.inherited ? undefined : source?.shape)
        cache.current = { version, task: locate(src, parent?.image, prior) }
      }
      cache.current.task.then(
        (data) => {
          if (active) {
            shapes.set(version, data)
            setLast({ version, data })
          }
        },
        (e) => {
          if (active) setLast({ version, reason: e.message })
        },
      )
    }, 120)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [enabled, src, parent, version, result, preset, failed, shapes])
  const shape = enabled ? (preset ?? result?.shape) : undefined
  const lines = useMemo(
    () => (shape ? automatic(shape, recipe, !!draft.flipSide, areas) : draft.lines),
    [shape, recipe, draft.lines, draft.flipSide, areas],
  )
  const pending = enabled && !shape && !failed
  return {
    lines,
    flipped: () => (shape ? automatic(shape, recipe, !draft.flipSide, areas) : lines),
    manual,
    pending,
    automatic: !!shape,
    available: !!recipe,
    retry,
    reason: failed ? last.reason : undefined,
    inherited: !!result?.inherited,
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
  disabled = false,
  review = false,
}: {
  src: string
  t: Translate
  area: ReturnType<typeof useProtection>
  edit: () => void
  reset: () => void
  disable: () => void
  flip: () => void
  disabled?: boolean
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
        disabled={disabled}
        aria-label={review ? (failed ? 'Options' : t('Adjust', 'Ajuster')) : label}
        title={label}
        className={review ? 'adjustArea' : 'glass protectionTrigger ' + (lines.length ? 'sel' : '')}
      >
        {review ? (
          <>
            {failed ? t('Options', 'Options') : t('Adjust', 'Ajuster')}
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
                    : failed
                      ? t('Retry', 'Réessayer')
                      : t('Full image', 'Image entière')}
            </span>
          </>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="versionMenu areaMenu" side="top" sideOffset={6} collisionPadding={8}>
          {failed && !review && (
            <Menu.Item onSelect={area.retry}>{t('Retry detection', 'Relancer la détection')}</Menu.Item>
          )}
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
          {!failed && (
            <Menu.Item onSelect={edit}>
              <Brush />
              {t('Edit area', 'Zone à modifier')}
            </Menu.Item>
          )}
          {(failed || pending || automatic || manual) && (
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
                ? area.inherited
                  ? t(
                      'Source outline reused. Check the blue area.',
                      'Contour de la source repris. Vérifiez la zone bleue.',
                    )
                  : t(
                      'Estimated area. Only blue can change.',
                      'Zone estimée. Seul le bleu peut changer.',
                    )
                : manual
                  ? t('Everything outside the blue area is locked.', 'Tout est verrouillé hors du bleu.')
                  : failed
                    ? area.reason === 'Detector unavailable' || area.reason === 'Detection timeout'
                      ? t(
                          'Detector unavailable. No photo sent. Retry on this device.',
                          'Détecteur indisponible. Aucun envoi. Réessayez sur cet appareil.',
                        )
                      : area.reason === 'Ambiguous car'
                        ? t(
                            'Several possible vehicles. Use a photo of one car. No photo sent.',
                            'Plusieurs véhicules possibles. Cadrez une seule voiture. Aucun envoi.',
                          )
                        : t(
                            'Could not isolate one car. Retry or use another photo. No photo sent.',
                            'Voiture non isolée. Réessayez ou changez de photo. Aucun envoi.',
                          )
                    : t('The entire image can change.', 'Toute la photo peut changer.')}
          </small>
        </div>
      </div>
      {failed ? (
        <div className="areaRecovery">
          <button onClick={area.retry}>{t('Retry', 'Réessayer')}</button>
          {controls}
        </div>
      ) : (
        controls
      )}
    </div>
  )
}
