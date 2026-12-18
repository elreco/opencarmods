import { useMaskTools } from './useMaskTools'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Brush,
  Maximize2,
  Minimize2,
  Plus,
  Minus,
  LockKeyhole,
  Undo2,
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
  saving,
  recover,
  locked,
  comparison,
  viewIndex,
  viewControl,
  historyControls,
  base,
  demo,
  pending,
  quick,
  lines,
  automaticZone,
  areaControl,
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
  saving: boolean
  recover?: () => void
  locked: boolean
  viewControl: React.ReactNode
  historyControls: React.ReactNode
  src: string
  base: string
  demo: boolean
  pending: number
  quick: Pick<ReturnType<typeof useQuickPreview>, 'loading' | 'auto' | 'image' | 'previous'> & {
    label?: string
    partial?: { image: string; index: number }
  }
  areaControl: React.ReactNode
  automaticZone: boolean
  lines: Stroke[]
  setLines: (v: Stroke[]) => void
  paint: boolean
  setPaint: (p: boolean) => void
  hide: () => void
}) {
  const visibleResult = quick.image || quick.previous
  const live = !!visibleResult && !paint
  const [before, setBefore] = useState(false)
  const display = live ? visibleResult! : src
  const reference = live && !comparison ? src : base
  const [side, setSide] = useState(false),
    [split, setSplit] = useState(48),
    [full, setFull] = useState(false)
  const [zoom, setZoom] = useState(1),
    [pan, setPan] = useState([0, 0])
  const mask = useRef<HTMLCanvasElement>(null),
    drag = useRef<number[]>([])
  const [dims, setDims] = useState([1600, 1000]),
    [size, setSize] = useState([800, 500]),
    wrap = useRef<HTMLDivElement>(null)
  const tools = useMaskTools({
    active: paint && !before,
    canvas: mask,
    lines,
    setLines,
    t,
    pixels: dims[0],
  })
  const { box: rect, erase } = tools
  useLayoutEffect(() => {
    setBefore(false)
  }, [src, quick.image, pending, viewIndex])
  // Keep the stage, fullscreen and keyboard focus while switching angles. A
  // crop, pan offset or in-progress brush stroke belongs to the outgoing view.
  useLayoutEffect(() => {
    drag.current = []
    adjust(1)
  }, [viewIndex])
  useEffect(() => {
    if (!comparison) return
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
    }
  }, [paint])
  useEffect(() => {
    if (mask.current) drawMask(mask.current, lines)
  }, [lines, dims, paint, before, side])
  useEffect(() => {
    if (!live && display === base) setBefore(false)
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
  useLayoutEffect(() => {
    if (quick.loading) {
      setBefore(false)
      if (locked) adjust(1)
    }
  }, [quick.loading, locked])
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
          {quick.partial && !before && !paint && (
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
              style={{ opacity: 0.52 }}
              {...tools.events}
            />
          )}
          {tools.cursor}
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
            : t('Brush over the area you want AI to edit.', 'Peignez la zone que l’IA pourra modifier.')}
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
            aria-label={
              full ? t('Exit fullscreen', 'Quitter le plein écran') : t('Fullscreen', 'Plein écran')
            }
            data-tip={
              full ? t('Exit fullscreen', 'Quitter le plein écran') : t('Fullscreen', 'Plein écran')
            }
            onClick={() => setFull(!full)}
          >
            {full ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
      </div>
      {modeSwitch && (quick.loading || quick.auto || saving || recover) && (
        <div className="previewState row" role="status">
          {recover && (
            <button onClick={recover}>
              <Undo2 />
              {t('Edit before redaction', 'Reprendre avant masquage')}
            </button>
          )}
          {saving && <span>{t('Auto-save after 15 s', 'Enregistrement après 15 s')}</span>}
          {quick.loading ? (
            <>
              <LoaderCircle />
              {quick.label ??
                (quick.partial
                  ? t('Refining render…', 'Affinage du rendu…')
                  : t('Rendering…', 'Rendu en cours…'))}{' '}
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
              {tools.toolbar}
              <button
                disabled={!lines.length || automaticZone}
                onClick={hide}
                aria-label={t('Redact…', 'Masquer…')}
                data-tip={t(
                  'Privacy · Hide details under black paint in a copy',
                  'Confidentialité · Cacher des détails en noir sur une copie',
                )}
              >
                <Shield />
                {t('Redact…', 'Masquer…')}
              </button>
              <button
                className="sel"
                aria-label={t('Done', 'Terminer')}
                data-tip={t('Done', 'Terminer')}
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
                    aria-label={t('Edit area', 'Zone à modifier')}
                    data-tip={t('Edit area', 'Zone à modifier')}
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
              <div className="glass row tools zoom">
                <button
                  aria-label={t('Zoom out', 'Dézoomer')}
                  data-tip={t('Zoom out', 'Dézoomer')}
                  onClick={() => adjust(zoom - 0.25)}
                  disabled={zoom === 1}
                >
                  <Minus />
                </button>
                <button
                  aria-label={t('Fit image', 'Ajuster')}
                  data-tip={t('Fit image', 'Ajuster')}
                  onClick={() => adjust(1)}
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  aria-label={t('Zoom in', 'Zoomer')}
                  data-tip={t('Zoom in', 'Zoomer')}
                  disabled={zoom === 4}
                  onClick={() => adjust(zoom + 0.25)}
                >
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
