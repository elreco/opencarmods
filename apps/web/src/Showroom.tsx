import { SignatureSwitch, useSignature } from './SignatureSwitch'
import { makeClip, videoMime } from './viewVideo'
import { save } from './images'
import { Video } from 'lucide-react'
import { useEffect, useRef, useState, lazy, Suspense } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, Box } from 'lucide-react'
import { selectedImage, viewLabel, viewsOf } from './views'
import type { Shared } from './ViewStudio'
const Volume = lazy(() => import('./Volume'))
export function Showroom({
  p,
  t,
  mode,
  volume,
  busy,
  wait,
}: Shared & { mode: 'show' | 'volume'; volume: () => void }) {
  const branding = useSignature()
  const all = viewsOf(p)
  const exteriors = all.filter((v) => !v.interior)
  const [index, show] = useState(p.activeView ?? 0),
    [play, auto] = useState(false),
    [before, original] = useState(false)
  const drag = useRef<number | null>(null),
    strip = useRef<HTMLDivElement>(null)
  const n = all.length,
    angle = all[index]
  const src = before ? angle.versions[0].image : selectedImage(angle)
  function jump(i: number) {
    auto(false)
    show((i + n) % n)
  }
  useEffect(() => {
    if (!play) return
    const timer = setInterval(() => show((i) => (i + 1) % n), 1250)
    return () => clearInterval(timer)
  }, [play, n])
  useEffect(() => {
    const el = strip.current?.children[index] as HTMLElement | undefined
    if (el && strip.current)
      strip.current.scrollLeft = el.offsetLeft - (strip.current.clientWidth - el.clientWidth) / 2
  }, [index, mode])
  const [options, toggle] = useState(false),
    [portrait, orient] = useState(false),
    [progress, tick] = useState(0),
    [error, warn] = useState('')
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])
  const order = all.slice(index).concat(all.slice(0, index))
  const mime = videoMime()
  async function record() {
    if (busy || abort.current) return
    const ctrl = new AbortController()
    abort.current = ctrl
    wait(true)
    tick(0)
    warn('')
    try {
      const movie = await makeClip(
        order.map((v) => (before ? v.versions[0].image : selectedImage(v))),
        portrait,
        ctrl.signal,
        tick,
        branding.signed,
      )
      if (!ctrl.signal.aborted)
        save(movie, 'opencarmods-showroom.' + (movie.type === 'video/mp4' ? 'mp4' : 'webm'))
    } catch {
      if (!ctrl.signal.aborted)
        warn(
          t(
            'Recording failed. Keep this tab visible or try another browser.',
            'Échec vidéo. Gardez cet onglet visible ou essayez un autre navigateur.',
          ),
        )
    } finally {
      abort.current = null
      wait(false)
    }
  }
  if (mode === 'volume')
    return (
      <Suspense fallback={<p role="status">{t('Loading…', 'Chargement…')}</p>}>
        <Volume views={exteriors} t={t} />
      </Suspense>
    )
  const rendered = all.some((v) => v.index > 0)

  return (
    <>
      <div
        className="showFrame"
        tabIndex={0}
        role="region"
        aria-label={t('Showroom · Use arrow keys to browse', 'Showroom · Flèches pour naviguer')}
        onKeyDown={(e) => {
          if (!busy && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
            e.preventDefault()
            jump(index + (e.key === 'ArrowLeft' ? -1 : 1))
          }
        }}
        onPointerDown={(e) => {
          if (busy) return
          auto(false)
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = e.clientX
        }}
        onPointerMove={(e) => {
          if (drag.current === null || busy) return
          const d = e.clientX - drag.current
          if (Math.abs(d) > Math.max(32, e.currentTarget.clientWidth / Math.max(6, n))) {
            show((i) => (i + n - Math.sign(d)) % n)
            drag.current = e.clientX
          }
        }}
        onLostPointerCapture={() => (drag.current = null)}
      >
        <img src={src} draggable={false} alt={viewLabel(angle, index, t)} />
        <small>
          {viewLabel(angle, index, t)} · {before ? 'Original' : angle.versions[angle.index].name}
        </small>
      </div>
      <div className="viewBar playback">
        <div>
          <button
            aria-label={t('Previous view', 'Vue précédente')}
            data-tip={t('Previous view', 'Vue précédente')}
            disabled={busy}
            onClick={() => jump(index - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label={play ? 'Pause' : t('Play', 'Lecture')}
            data-tip={play ? 'Pause' : t('Play', 'Lecture')}
            disabled={busy}
            onClick={() => auto(!play)}
          >
            {play ? <Pause /> : <Play />}
          </button>
          <button
            aria-label={t('Next view', 'Vue suivante')}
            data-tip={t('Next view', 'Vue suivante')}
            disabled={busy}
            onClick={() => jump(index + 1)}
          >
            <ChevronRight />
          </button>
        </div>
        <small>
          {index + 1} / {n}
        </small>
        {rendered && (
          <div>
            <button aria-pressed={before} disabled={busy} onClick={() => original(true)}>
              {t('Before', 'Avant')}
            </button>
            <button aria-pressed={!before} disabled={busy} onClick={() => original(false)}>
              {t('After', 'Après')}
            </button>
          </div>
        )}
      </div>
      <div className="showStrip" ref={strip}>
        {all.map((v, i) => (
          <button
            key={i}
            aria-label={viewLabel(v, i, t)}
            data-tip={viewLabel(v, i, t)}
            aria-pressed={index === i}
            disabled={busy}
            onClick={() => jump(i)}
          >
            <img alt="" src={before ? v.versions[0].image : selectedImage(v)} />
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {options ? (
        <>
          <small>
            {before
              ? t('Original photos', 'Photos originales')
              : t('Current versions', 'Versions actuelles')}{' '}
            · {n} {t('views', 'vues')} · {n * 1.25} s · {mime?.startsWith('video/mp4') ? 'MP4' : 'WebM'}{' '}
            · {t('Local export. Keep the tab visible.', 'Export local. Gardez l’onglet visible.')}
          </small>
          {!busy && <SignatureSwitch t={t} {...branding} />}
          {busy ? (
            <div className="viewBar" role="status">
              <progress value={progress} max="100" />
              {progress}%<button onClick={() => abort.current?.abort()}>{t('Cancel', 'Annuler')}</button>
            </div>
          ) : (
            <div className="viewLine">
              <button aria-pressed={!portrait} onClick={() => orient(false)}>
                16:9
              </button>
              <button aria-pressed={portrait} onClick={() => orient(true)}>
                9:16
              </button>
              <button
                className="primary grow"
                onClick={() => {
                  auto(false)
                  void record()
                }}
              >
                {t('Save video', 'Enregistrer la vidéo')}
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <small>
            {t(
              'Drag to browse in photo order. Each view shows its selected version.',
              'Faites glisser pour parcourir les photos dans l’ordre. Chaque vue affiche sa version sélectionnée.',
            )}
          </small>
          <div className="viewActions">
            {exteriors.length > 1 && (
              <button
                onClick={() => {
                  auto(false)
                  volume()
                }}
              >
                <Box />
                3D · {t('Beta', 'Bêta')}
              </button>
            )}
            <button
              className="primary"
              disabled={!mime}
              onClick={() => {
                auto(false)
                toggle(true)
              }}
            >
              <Video />
              {t('Export video', 'Exporter la vidéo')}
            </button>
          </div>
          {!mime && (
            <small>
              {t(
                'This browser cannot record video.',
                'Ce navigateur ne permet pas l’enregistrement vidéo.',
              )}
            </small>
          )}
        </>
      )}
    </>
  )
}
