import { useEffect, useRef, useState } from 'react'
import {
  Maximize2,
  Minimize2,
  Plus,
  Minus,
  Brush,
  Undo2,
  Eraser,
  Trash2,
  Check,
  Columns2,
  SquareSplitHorizontal,
  ChevronLeft,
  ChevronRight,
  Shield,
  X,
} from 'lucide-react'
import { drawMask, type Stroke } from './images'
import type { Translate } from './options'
export function Canvas({
  t,
  src,
  titleButton,
  historyControls,
  base,
  demo,
  lines,
  setLines,
  paint,
  setPaint,
  hide,
  preview,
  discard,
  commit,
}: {
  t: Translate
  titleButton: React.ReactNode
  historyControls: React.ReactNode
  src: string
  base: string
  demo: boolean
  lines: Stroke[]
  setLines: (v: Stroke[]) => void
  paint: boolean
  setPaint: (p: boolean) => void
  hide: () => void
  preview: boolean
  discard: () => void
  commit: () => void
}) {
  const [before, setBefore] = useState(false),
    [side, setSide] = useState(false),
    [split, setSplit] = useState(48),
    [full, setFull] = useState(false)
  const [zoom, setZoom] = useState(1),
    [pan, setPan] = useState([0, 0]),
    [width, setWidth] = useState(4),
    [erase, setErase] = useState(false)
  const mask = useRef<HTMLCanvasElement>(null),
    drag = useRef<number[]>([]),
    drawing = useRef<Stroke | null>(null)
  const [dims, setDims] = useState([1600, 1000]),
    [size, setSize] = useState([800, 500]),
    wrap = useRef<HTMLDivElement>(null)
  const widthRatio = size[0] / dims[0],
    heightRatio = size[1] / dims[1]
  // Keep the entire imported photo accessible. Only the demo has known safe margins.
  const immersive = demo && !paint && !full && zoom === 1
  const ratio = immersive
    ? Math.min(Math.max(widthRatio, heightRatio), widthRatio * 1.09, heightRatio * 1.19)
    : Math.min(widthRatio, heightRatio)
  useEffect(() => {
    const obs = new ResizeObserver(([e]) => setSize([e.contentRect.width, e.contentRect.height]))
    obs.observe(wrap.current!)
    return () => obs.disconnect()
  }, [])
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
    if (paint) setBefore(false)
  }, [paint])
  useEffect(() => {
    if (mask.current) drawMask(mask.current, lines)
  }, [lines, dims, paint, before, side])
  useEffect(() => {
    if (src === base) setBefore(false)
  }, [src, base])
  function adjust(n: number) {
    setZoom(Math.min(4, Math.max(1, n)))
    setPan([0, 0])
  }
  const compare = t('Compare', 'Comparer')
  function point(e: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const r = e.currentTarget.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
  }
  return (
    <div
      className={
        'stage ' +
        (full ? 'full ' : '') +
        (paint ? 'painting ' : '') +
        (before ? 'comparing ' : '') +
        (immersive ? 'immersive' : '')
      }
      ref={wrap}
    >
      {immersive && !before && <img className="backdrop" alt="" src={src} />}

      {before && side ? (
        <div className="pair">
          <img src={base} alt={t('Before', 'Avant')} />
          <img src={src} alt={t('After', 'Après')} />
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
            src={src}
            draggable={false}
            onLoad={(e) => setDims([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])}
            alt={t('Vehicle preview', 'Aperçu du véhicule')}
          />
          {before && (
            <img
              src={base}
              draggable={false}
              style={{ clipPath: 'inset(0 ' + (100 - split) + '% 0 0)' }}
            />
          )}
          {!before && (
            <canvas
              ref={mask}
              width={dims[0]}
              height={dims[1]}
              style={{ pointerEvents: paint ? 'auto' : 'none', opacity: paint ? 0.52 : 0 }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                drawing.current = { width: width / 100, points: [point(e)], erase }
                drawMask(e.currentTarget, [...lines, drawing.current])
              }}
              onPointerMove={(e) => {
                if (drawing.current) {
                  drawing.current.points.push(point(e))
                  drawMask(e.currentTarget, [...lines, drawing.current])
                }
              }}
              onLostPointerCapture={() => {
                if (drawing.current) setLines([...lines, drawing.current])
                drawing.current = null
              }}
            />
          )}
        </div>
      )}
      {before && !side && (
        <>
          <div className="split" style={{ left: split + '%' }}>
            <span>
              <ChevronLeft />
              <ChevronRight />
            </span>
          </div>
          <input
            aria-label={compare}
            className="slider"
            type="range"
            min="0"
            max="100"
            value={split}
            onChange={(e) => setSplit(+e.target.value)}
          />
        </>
      )}
      <div className="stageTop row">
        {before ? (
          <button className="glass" onClick={() => setSide(!side)}>
            <Columns2 />
            {side ? t('Slider', 'Curseur') : t('Side by side', 'Côte à côte')}
          </button>
        ) : (
          <div className="identity">
            <div className="eyebrow">
              <i />
              {paint
                ? t('Mask', 'Masque')
                : preview
                  ? t('Preview', 'Aperçu')
                  : demo
                    ? t('Demo project', 'Projet démo')
                    : t('My project', 'Mon projet')}
            </div>
            {titleButton}
          </div>
        )}
        <div className="row gap-2">
          {!paint && src !== base && (
            <button
              className={'glass ' + (before ? 'sel' : '')}
              onClick={() => {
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
      {before ? (
        <div className="labels">
          <b>{t('Before', 'Avant')}</b>
          <b>{t('After', 'Après')}</b>
        </div>
      ) : (
        <div className="stageBottom row">
          {paint ? (
            <div className="glass row tools">
              <button
                className={!erase ? 'sel' : ''}
                title={t('Brush', 'Pinceau')}
                onClick={() => setErase(false)}
              >
                <Brush />
              </button>
              <button
                className={erase ? 'sel' : ''}
                title={t('Erase', 'Gommer')}
                onClick={() => setErase(true)}
              >
                <Eraser />
              </button>
              <input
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
                disabled={!lines.length}
                onClick={hide}
                title={t('Black out selection before upload', 'Occulter la sélection avant envoi')}
              >
                <Shield />
                {t('Redact', 'Masquer')}
              </button>
              <button className="sel" title="OK" onClick={() => setPaint(false)}>
                <Check />
              </button>
            </div>
          ) : (
            <>
              <div className="row edits">
                {historyControls}
                <button
                  className={'glass ' + (lines.length ? 'sel' : '')}
                  onClick={() => setPaint(true)}
                >
                  <Brush />
                  {t('Mask', 'Masque')}
                  {lines.length ? ' •' : ''}
                </button>
              </div>
              {preview ? (
                <div className="glass row tools">
                  <button onClick={discard} title={t('Discard', 'Annuler')}>
                    <X />
                  </button>
                  <button className="sel" onClick={commit}>
                    <Check />
                    {t('Apply', 'Appliquer')}
                  </button>
                </div>
              ) : (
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
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
