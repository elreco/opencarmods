import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react'
import { Brush, Eraser, RefreshCw, SquareDashed, Trash2, Undo2 } from 'lucide-react'
import { drawMask, type Stroke } from './images'
import type { Translate } from './options'
import './maskTools.css'

type Tool = 'brush' | 'erase' | 'box'
type PenEvent = PointerEvent<HTMLCanvasElement>

function point(e: PenEvent): [number, number] {
  const bounds = e.currentTarget.getBoundingClientRect()
  return [(e.clientX - bounds.left) / bounds.width, (e.clientY - bounds.top) / bounds.height]
}

export function useMaskTools({
  active,
  canvas,
  lines,
  setLines,
  t,
  base,
  scene = false,
  pixels,
}: {
  active: boolean
  canvas: RefObject<HTMLCanvasElement | null>
  lines: Stroke[]
  setLines: (lines: Stroke[]) => void
  t: Translate
  base?: HTMLCanvasElement
  scene?: boolean
  pixels: number
}) {
  const [tool, select] = useState<Tool>('brush')
  // Stroke width is a fraction of the source width, including after display zoom.
  const [size, resize] = useState(scene ? 3 : 4)
  const ring = useRef<HTMLSpanElement>(null)
  const stroke = useRef<{ id: number; line: Stroke } | null>(null)
  const preview = useRef<number>(0)
  const box = tool === 'box',
    erase = tool === 'erase'
  const undo = () => setLines(lines.slice(0, -1))
  const max = scene ? 18 : 20
  function change(value: number) {
    if (box || stroke.current) return
    resize(Math.max(0.5, Math.min(max, value)))
    const cursor = ring.current
    if (!cursor || cursor.dataset.over) return
    cursor.dataset.sample = 'true'
    clearTimeout(preview.current)
    preview.current = window.setTimeout(() => delete cursor.dataset.sample, 1000)
  }
  useEffect(() => {
    if (!active) return
    return () => {
      stroke.current = null
      clearTimeout(preview.current)
    }
  }, [active])
  useEffect(() => {
    if (!active) return
    const surface = canvas.current
    function wheel(e: WheelEvent) {
      if (!e.altKey || e.ctrlKey || e.metaKey || !e.deltaY || box || stroke.current) return
      e.preventDefault()
      resize((prev) => Math.max(0.5, Math.min(max, prev - Math.sign(e.deltaY) * 0.5)))
    }
    function key(e: KeyboardEvent) {
      const el = canvas.current
      const target = e.target
      if (
        !el?.isConnected ||
        el.closest('[hidden],[inert],[aria-hidden=true]') ||
        stroke.current ||
        e.defaultPrevented ||
        e.isComposing ||
        (e.altKey && e.key !== '[' && e.key !== ']') ||
        (target instanceof HTMLElement &&
          (target.isContentEditable || target.matches('input:not([type=range]), textarea, select')))
      )
        return
      if (document.querySelector('[role=dialog]') !== el.closest('[role=dialog]')) return
      const k = e.key.toLowerCase()
      // AltGr produces brackets on French layouts.
      if ((k === '[' || k === ']') && !e.metaKey) change(size + (k === '[' ? -0.5 : 0.5))
      else if (e.metaKey || e.ctrlKey) {
        if (k !== 'z' || e.shiftKey || !lines.length) return
        undo()
      } else if (k === 'b') select('brush')
      else if (k === 'e') select('erase')
      else if (k === 'r' && !scene) select('box')
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    surface?.addEventListener('wheel', wheel, { passive: false })
    return () => {
      window.removeEventListener('keydown', key)
      surface?.removeEventListener('wheel', wheel)
    }
  })
  function track(e: PenEvent) {
    const pos = point(e)
    const cursor = ring.current
    if (cursor) {
      delete cursor.dataset.sample
      cursor.style.left = pos[0] * 100 + '%'
      cursor.style.top = pos[1] * 100 + '%'
      if (pos.every((n) => n >= 0 && n <= 1)) cursor.dataset.over = 'true'
      else delete cursor.dataset.over
    }
    return pos
  }
  function leave(e: PenEvent) {
    if (e.isPrimary && ring.current) delete ring.current.dataset.over
  }
  function finish(e: PenEvent) {
    const pending = stroke.current
    if (pending?.id !== e.pointerId) return
    stroke.current = null
    if (e.pointerType === 'touch' || e.type === 'pointercancel') leave(e)
    const { line } = pending
    if (e.type === 'pointercancel' || (line.rect && line.points.length !== 2)) {
      drawMask(e.currentTarget, lines, base)
      return
    }
    setLines([...lines, line])
  }
  const events = active
    ? {
        onPointerEnter: (e: PenEvent) => {
          if (e.isPrimary && e.pointerType !== 'touch') track(e)
        },
        onPointerLeave: leave,
        onPointerDown: (e: PenEvent) => {
          if (!e.isPrimary || e.button !== 0 || stroke.current) return
          e.currentTarget.setPointerCapture(e.pointerId)
          const line = { width: size / 100, points: [track(e)], erase, rect: box }
          stroke.current = { id: e.pointerId, line }
          drawMask(e.currentTarget, [...lines, line], base)
        },
        onPointerMove: (e: PenEvent) => {
          if (!e.isPrimary || (e.pointerType === 'touch' && !stroke.current)) return
          const pos = track(e)
          if (stroke.current?.id !== e.pointerId) return
          const { line } = stroke.current
          if (line.rect) line.points[1] = pos
          else line.points.push(pos)
          drawMask(e.currentTarget, [...lines, line], base)
        },
        onPointerUp: finish,
        onPointerCancel: finish,
        onLostPointerCapture: finish,
      }
    : undefined
  const cursor = active && (
    <span
      ref={ring}
      hidden={box}
      aria-hidden="true"
      className={'brushRing' + (erase ? ' subtract' : '')}
      style={{ width: size + '%' }}
    />
  )
  const brush = scene ? t('Protect', 'Protéger') : t('Brush', 'Pinceau')
  const remove = t('Erase', 'Gommer')
  const rectangle = t('Rectangle', 'Rectangle')
  const clear = scene ? t('Reset selection', 'Réinitialiser la sélection') : t('Clear', 'Effacer')
  const sizeLabel = t('Brush size', 'Taille du pinceau')
  const value = Math.round((size * pixels) / 100) + ' px'
  const toolbar = (
    <>
      <button
        aria-pressed={tool === 'brush'}
        aria-label={brush}
        data-tip={brush + ' · B'}
        className={tool === 'brush' ? 'sel' : ''}
        disabled={!active}
        onClick={() => select('brush')}
      >
        <Brush />
        {scene && brush}
      </button>
      <button
        aria-pressed={erase}
        aria-label={remove}
        data-tip={remove + ' · E'}
        className={erase ? 'sel' : ''}
        disabled={!active}
        onClick={() => select('erase')}
      >
        <Eraser />
      </button>
      {!scene && (
        <button
          aria-pressed={box}
          aria-label={rectangle}
          data-tip={rectangle + ' · R'}
          className={box ? 'sel' : ''}
          onClick={() => select('box')}
        >
          <SquareDashed />
        </button>
      )}
      <label
        className="brushSize"
        data-tip={sizeLabel + t(' · [ ] or Alt + wheel', ' · [ ] ou Alt + molette')}
      >
        <input
          disabled={box || !active}
          aria-label={sizeLabel}
          aria-valuetext={value}
          type="range"
          min=".5"
          step=".5"
          max={max}
          value={size}
          onChange={(e) => change(+e.target.value)}
        />
        <span aria-hidden="true">{box ? '—' : value}</span>
      </label>
      <button
        disabled={!lines.length}
        aria-label={t('Undo', 'Annuler')}
        data-tip={
          t('Undo stroke', 'Annuler le tracé') +
          ' · ' +
          (/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl') +
          ' Z'
        }
        onClick={undo}
      >
        <Undo2 />
      </button>
      <button disabled={!lines.length} aria-label={clear} data-tip={clear} onClick={() => setLines([])}>
        {scene ? <RefreshCw /> : <Trash2 />}
      </button>
    </>
  )
  return { cursor, events, toolbar, box, erase }
}
