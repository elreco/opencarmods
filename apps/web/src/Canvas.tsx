import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Maximize2,
  Minimize2,
  Plus,
  Minus,
  Brush,
  SquareDashed,
  LockKeyhole,
  Undo2,
  Eraser,
  Trash2,
  Check,
  Columns2,
  SquareSplitHorizontal,
  ChevronLeft,
  ChevronRight,
  Shield,
  LoaderCircle,
} from 'lucide-react'
import { drawMask, type Stroke } from './images'
import type { Translate } from './options'
import type { useQuickPreview } from './useQuickPreview'
import './scan.css'
function Elapsed() {
  const [start] = useState(Date.now)
  const [seconds, update] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => update(Math.floor((Date.now() - start) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [start])
  return (
    <time aria-hidden="true">
      {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
    </time>
  )
}
export function Canvas({
  t,
  src,
  titleButton,
  notify,
  photoType,
  stopAuto,
  locked,
  comparison,
  viewIndex,
  viewControl,
  historyControls,
  base,
  demo,
  pending,
  quick,
  original,
  rendered,
  selectRender,
  lines,
  automaticZone,
  areaControl,
  findingArea,
  setLines,
  paint,
  setPaint,
  hide,
}: {
  t: Translate
  notify: (message: string) => void
  titleButton: React.ReactNode
  comparison?: object
  viewIndex: number
  photoType?: React.ReactNode
  stopAuto: () => void
  locked: boolean
  viewControl: React.ReactNode
  historyControls: React.ReactNode
  src: string
  base: string
  demo: boolean
  pending: number
  quick: Pick<ReturnType<typeof useQuickPreview>, 'loading' | 'auto' | 'image' | 'previous'> & {
    partial?: { image: string; index: number }
  }
  original: string
  rendered: boolean
  selectRender?: () => void
  areaControl: React.ReactNode
  findingArea: boolean
  automaticZone: boolean
  lines: Stroke[]
  setLines: (v: Stroke[]) => void
  paint: boolean
  setPaint: (p: boolean) => void
  hide: () => void
}) {
  const [showSource, setSource] = useState(false)
  const visibleResult = quick.image || quick.previous
  const live = !!visibleResult && !showSource && !paint
  const previewSelected = !showSource && !!(rendered || visibleResult || quick.loading)
  const [before, setBefore] = useState(false)
  const display = live ? visibleResult! : showSource && !paint && !before ? original : src
  const reference = live && !comparison ? src : base
  const [side, setSide] = useState(false),
    [split, setSplit] = useState(48),
    [full, setFull] = useState(false)
  const [zoom, setZoom] = useState(1),
    [pan, setPan] = useState([0, 0]),
    [width, setWidth] = useState(4),
    [erase, setErase] = useState(false)
  const [rect, rectangle] = useState(false)
  const mask = useRef<HTMLCanvasElement>(null),
    drag = useRef<number[]>([]),
    drawing = useRef<Stroke | null>(null)
  const [dims, setDims] = useState([1600, 1000]),
    [size, setSize] = useState([800, 500]),
    wrap = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    setSource(false)
    setBefore(false)
  }, [src, quick.image, pending, viewIndex])
  // Keep the stage, fullscreen and keyboard focus while switching angles. A
  // crop, pan offset or in-progress brush stroke belongs to the outgoing view.
  useLayoutEffect(() => {
    drag.current = []
    drawing.current = null
    adjust(1)
  }, [viewIndex])
  useEffect(() => {
    if (!comparison) return
    setSource(false)
    adjust(1)
    setBefore(true)
  }, [comparison])
  const flash = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = flash.current
    if (!c || !automaticZone || !lines.length) return
    drawMask(c, lines)
    const anim = c.animate(
      [{ opacity: 0.42, offset: 0 }, { opacity: 0.42, offset: 0.55 }, { opacity: 0 }],
      { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1800 },
    )
    return () => anim.cancel()
  }, [automaticZone, lines, dims])
  const widthRatio = size[0] / dims[0],
    heightRatio = size[1] / dims[1]
  // Keep the entire imported photo accessible. Only the demo has known safe margins.
  const immersive = demo && !before && !paint && !full && zoom === 1
  const ratio = immersive
    ? Math.min(Math.max(widthRatio, heightRatio), widthRatio * 1.09, heightRatio * 1.19)
    : Math.min(widthRatio, heightRatio)
  useLayoutEffect(() => {
    const el = wrap.current!
    setSize([el.clientWidth, el.clientHeight])
    const obs = new ResizeObserver(([e]) => setSize([e.contentRect.width, e.contentRect.height]))
    obs.observe(el)
    return () => obs.disconnect()
  }, [full])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFull(false)
        setBefore(false)
        setPaint(false)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    if (paint) {
      setBefore(false)
      setSource(false)
    }
  }, [paint])
  useEffect(() => {
    if (mask.current) drawMask(mask.current, lines)
  }, [lines, dims, paint, before, side])
  useEffect(() => {
    if (!live && !showSource && display === base) setBefore(false)
  }, [display, base, live])
  function adjust(n: number) {
    setZoom(Math.min(4, Math.max(1, n)))
    setPan([0, 0])
  }
  function moveSplit(e: React.PointerEvent<HTMLDivElement>) {
    const bounds = e.currentTarget.getBoundingClientRect()
    setSplit(Math.max(0, Math.min(100, ((e.clientX - bounds.left) * 100) / bounds.width)))
  }
  const compare = t('Compare', 'Comparer')
  const unavailable = quick.loading
    ? t('Wait for the render to finish.', 'Attendez la fin du rendu.')
    : !before && display === reference
      ? t(
          'Select or generate a different render for this view.',
          'Sélectionnez ou générez un autre rendu pour cette vue.',
        )
      : ''
  function point(e: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const r = e.currentTarget.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
  }
  useEffect(() => {
    if (quick.loading) {
      setBefore(false)
      setSource(false)
    }
  }, [quick.loading])
  const modeSwitch = !paint && !before
  return (
    <div
      className={
        'stage ' +
        (full ? 'full ' : '') +
        (paint ? 'painting ' : '') +
        (before ? 'comparing ' : '') +
        (modeSwitch ? 'withModes ' : '') +
        (immersive ? 'immersive' : '')
      }
      ref={wrap}
    >
      {!paint && !full && !(before && side) && (
        <img className="backdrop" alt="" src={display} draggable={false} />
      )}

      {before && side ? (
        <div className="pair">
          <img src={reference} alt={t('Before', 'Avant')} />
          <img src={display} alt={t('After', 'Après')} />
        </div>
      ) : (
        <div
          className="picture"
          style={{
            width: dims[0] * ratio,
            height: dims[1] * ratio,
            transform: 'translate(' + pan[0] + 'px,' + pan[1] + 'px) scale(' + zoom + ')',
            cursor: zoom > 1 ? 'grab' : 'auto',
          }}
          onPointerDown={(e) => {
            if (zoom > 1 && !paint) {
              e.currentTarget.setPointerCapture(e.pointerId)
              drag.current = [e.clientX - pan[0], e.clientY - pan[1]]
            }
          }}
          onPointerMove={(e) => {
            if (!drag.current.length) return
            setPan(
              [e.clientX - drag.current[0], e.clientY - drag.current[1]].map((v, i) =>
                Math.max((-size[i] * (zoom - 1)) / 2, Math.min((size[i] * (zoom - 1)) / 2, v)),
              ),
            )
          }}
          onLostPointerCapture={() => (drag.current = [])}
        >
          <img
            className={live ? 'finalFrame' : undefined}
            src={display}
            draggable={false}
            onLoad={(e) => setDims([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])}
            alt={t('Vehicle preview', 'Aperçu du véhicule')}
          />
          {quick.partial && !showSource && !before && !paint && (
            <img
              className="partialFrame"
              draggable={false}
              key={quick.partial.index}
              src={quick.partial.image}
              alt=""
            />
          )}
          {before && (
            <img
              className="comparisonReference"
              src={reference}
              draggable={false}
              style={{ clipPath: 'inset(0 ' + (100 - split) + '% 0 0)' }}
            />
          )}
          {before && !side && (
            <>
              <div className="split" style={{ left: split + '%' }}>
                <span>
                  <ChevronLeft />
                  <ChevronRight />
                </span>
              </div>
              <div
                aria-label={compare}
                className="slider"
                role="slider"
                tabIndex={0}
                aria-valuenow={Math.round(split)}
                aria-valuemin={0}
                aria-valuemax={100}
                onKeyDown={(e) => {
                  const step = e.shiftKey ? 10 : 1
                  const values: Record<string, number> = {
                    ArrowLeft: split - step,
                    ArrowDown: split - step,
                    ArrowRight: split + step,
                    ArrowUp: split + step,
                    Home: 0,
                    End: 100,
                    PageUp: split + 10,
                    PageDown: split - 10,
                  }
                  if (Object.hasOwn(values, e.key)) {
                    e.preventDefault()
                    setSplit(Math.max(0, Math.min(100, values[e.key])))
                  }
                }}
                onPointerDown={(e) => {
                  e.preventDefault()
                  e.currentTarget.focus({ preventScroll: true })
                  e.currentTarget.setPointerCapture(e.pointerId)
                  moveSplit(e)
                }}
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) moveSplit(e)
                }}
              />
            </>
          )}
          {automaticZone && !paint && !before && !quick.loading && !live && (
            <canvas
              aria-hidden="true"
              ref={flash}
              style={{ opacity: 0, pointerEvents: 'none' }}
              width={dims[0]}
              height={dims[1]}
            />
          )}
          {paint && !before && (
            <canvas
              ref={mask}
              width={dims[0]}
              height={dims[1]}
              style={{ pointerEvents: paint ? 'auto' : 'none', opacity: paint ? 0.52 : 0 }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                drawing.current = { width: width / 100, points: [point(e)], erase, rect }
                drawMask(e.currentTarget, [...lines, drawing.current])
              }}
              onPointerMove={(e) => {
                if (drawing.current) {
                  if (drawing.current.rect) drawing.current.points[1] = point(e)
                  else drawing.current.points.push(point(e))
                  drawMask(e.currentTarget, [...lines, drawing.current])
                }
              }}
              onLostPointerCapture={() => {
                if (drawing.current && (!drawing.current.rect || drawing.current.points.length === 2))
                  setLines([...lines, drawing.current])
                drawing.current = null
              }}
            />
          )}
        </div>
      )}
      {paint && (
        <div className="brushHelp">
          <strong>
            {rect
              ? t('Drag a box around the part', 'Encadrez la pièce en glissant')
              : erase
                ? t('Erase the blue selection', 'Effacez la sélection bleue')
                : t('Paint the area to change', 'Peignez la zone à modifier')}
          </strong>
          {lines.length
            ? t(
                'Everything outside the blue area is locked.',
                'Tout ce qui est hors du bleu est verrouillé.',
              )
            : t(
                'Only blue areas change. Use Black out to hide a plate before sending.',
                'Seul le bleu changera. Pour cacher une plaque avant l’envoi, peignez-la puis choisissez Occulter.',
              )}
        </div>
      )}
      {quick.loading && modeSwitch && (
        <div className="previewProcess" aria-hidden="true">
          <div />
          <i />
        </div>
      )}
      <div className="stageTop row" inert={locked}>
        {before ? (
          <button className="glass" onClick={() => setSide(!side)}>
            <Columns2 />
            {side ? t('Slider', 'Curseur') : t('Side by side', 'Côte à côte')}
          </button>
        ) : (
          <div className="identity">
            <div className="eyebrow">
              {(paint || !photoType) && <i />}
              {!paint && photoType
                ? photoType
                : paint
                  ? t('Edit area', 'Zone à modifier')
                  : pending
                    ? pending +
                      t(
                        pending === 1 ? ' change pending' : ' changes pending',
                        pending === 1 ? ' modif. en attente' : ' modifs en attente',
                      )
                    : demo
                      ? t('Demo project', 'Projet démo')
                      : t('My project', 'Mon projet')}
            </div>
            {titleButton}
          </div>
        )}
        <div className="row gap-2">
          {!paint && !before && viewControl}
          {!paint && (
            <button
              className={'glass compareView ' + (before ? 'sel' : '')}
              aria-disabled={!!unavailable}
              data-tip={unavailable || undefined}
              onClick={() => {
                if (unavailable) return notify(unavailable)
                adjust(1)
                setBefore(!before)
              }}
            >
              <SquareSplitHorizontal />
              {before ? t('Done', 'Terminer') : compare}
            </button>
          )}
          <button
            className="glass square"
            title={t('Fullscreen', 'Plein écran')}
            onClick={() => setFull(!full)}
          >
            {full ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
      </div>
      {modeSwitch && (quick.loading || quick.auto) && (
        <div className="previewState row" role="status">
          {quick.loading ? (
            <>
              <LoaderCircle />
              {quick.partial
                ? t('Refining render…', 'Affinage du rendu…')
                : t('Rendering…', 'Rendu en cours…')}{' '}
              <Elapsed />
            </>
          ) : live && quick.previous ? (
            <span>{t('Updating…', 'Mise à jour…')}</span>
          ) : null}
          {(quick.auto || quick.loading) && (
            <button onClick={stopAuto}>
              {quick.loading ? t('Cancel', 'Annuler') : t('Auto on · Stop', 'Auto actif · Arrêter')}
            </button>
          )}
        </div>
      )}
      {before ? (
        <div className="labels">
          <b>{t('Before', 'Avant')}</b>
          <b>{t('After', 'Après')}</b>
        </div>
      ) : (
        <div className="stageBottom row" inert={locked}>
          {paint ? (
            <div className="glass row tools">
              <button
                className={!erase && !rect ? 'sel' : ''}
                title={t('Brush', 'Pinceau')}
                onClick={() => {
                  rectangle(false)
                  setErase(false)
                }}
              >
                <Brush />
              </button>
              <button
                className={erase ? 'sel' : ''}
                title={t('Erase', 'Gommer')}
                onClick={() => {
                  rectangle(false)
                  setErase(true)
                }}
              >
                <Eraser />
              </button>
              <button
                title={t('Rectangle', 'Rectangle')}
                className={rect ? 'sel' : ''}
                onClick={() => {
                  rectangle(true)
                  setErase(false)
                }}
              >
                <SquareDashed />
              </button>
              <input
                disabled={rect}
                aria-label={t('Brush size', 'Taille du pinceau')}
                type="range"
                min=".5"
                step=".5"
                max="20"
                value={width}
                onChange={(e) => setWidth(+e.target.value)}
              />
              <button title={t('Undo', 'Annuler')} onClick={() => setLines(lines.slice(0, -1))}>
                <Undo2 />
              </button>
              <button title={t('Clear', 'Effacer')} onClick={() => setLines([])}>
                <Trash2 />
              </button>
              <button
                disabled={!lines.length || automaticZone}
                onClick={hide}
                title={t('Black out selection before upload', 'Occulter la sélection avant envoi')}
              >
                <Shield />
                {t('Black out', 'Occulter')}
              </button>
              <button
                className="sel"
                aria-label={t('Done', 'Terminer')}
                title="OK"
                onClick={() => setPaint(false)}
              >
                <Check />
              </button>
            </div>
          ) : (
            <>
              <div className="row edits">
                {historyControls}
                {areaControl ?? (
                  <button
                    title={t('Edit area', 'Zone à modifier')}
                    className={'glass ' + (lines.length ? 'sel' : '')}
                    disabled={quick.loading}
                    onClick={() => setPaint(true)}
                  >
                    {lines.length ? <LockKeyhole /> : <Brush />}
                    <span>
                      {lines.length
                        ? t('Area locked', 'Zone verrouillée')
                        : t('Edit area', 'Zone à modifier')}
                    </span>
                  </button>
                )}
              </div>
              {modeSwitch && (
                <div className="modes glass row" role="group" aria-label={t('View', 'Affichage')}>
                  <button
                    aria-pressed={!previewSelected}
                    disabled={quick.loading}
                    onClick={() => setSource(true)}
                  >
                    {t('Original', 'Original')}
                  </button>
                  <button
                    aria-pressed={previewSelected}
                    disabled={
                      quick.loading ||
                      findingArea ||
                      (!rendered && !visibleResult && (pending > 0 || !selectRender))
                    }
                    onClick={() =>
                      !pending && !visibleResult && !rendered && selectRender
                        ? selectRender()
                        : setSource(false)
                    }
                  >
                    <i />
                    {t('AI render', 'Rendu IA')}
                  </button>
                </div>
              )}
              <div className="glass row tools zoom">
                <button title="−" onClick={() => adjust(zoom - 0.25)} disabled={zoom === 1}>
                  <Minus />
                </button>
                <button title={t('Fit image', 'Ajuster')} onClick={() => adjust(1)}>
                  {Math.round(zoom * 100)}%
                </button>
                <button title="+" onClick={() => adjust(zoom + 0.25)}>
                  <Plus />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
