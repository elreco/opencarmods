import { useEffect, useRef, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import type { Translate } from './options'
import type { View } from './storage'
import { selectedImage, viewLabel } from './views'
import { Choice } from './Choice'
import { reconstruct, drawHull, type Hull } from './volumeModel'

export default function Volume({ views, t }: { views: View[]; t: Translate }) {
  const initial = Math.max(
    0,
    views.findIndex((v) => v.angle === 0),
  )
  const [front, setFront] = useState(initial)
  const [side, setSide] = useState(() => {
    const i = views.findIndex((v) => v.angle === 2 || v.angle === 6)
    return i >= 0 ? i : initial ? 0 : 1
  })
  const [left, flip] = useState(true),
    [hull, store] = useState<Hull>(),
    [pending, wait] = useState(false),
    [error, warn] = useState(false)
  const [angle, turn] = useState(0.9),
    [tilt, lift] = useState(0.18)
  const ref = useRef<HTMLCanvasElement>(null),
    drag = useRef<number[] | undefined>(undefined),
    ctrl = useRef<AbortController | null>(null)
  useEffect(() => () => ctrl.current?.abort(), [])
  useEffect(() => {
    if (!hull || !ref.current) return
    const id = requestAnimationFrame(() => {
      if (ref.current) drawHull(ref.current, hull, angle, tilt)
    })
    return () => cancelAnimationFrame(id)
  }, [hull, angle, tilt])
  async function carve() {
    const job = new AbortController()
    ctrl.current = job
    wait(true)
    warn(false)
    try {
      const mesh = await reconstruct(
        selectedImage(views[front]),
        selectedImage(views[side]),
        left,
        job.signal,
      )
      if (!job.signal.aborted) store(mesh)
    } catch {
      if (!job.signal.aborted) warn(true)
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <p>
        {t(
          'Untextured local shape from two silhouettes. Use straight, level front and side shots of the same car. Hidden surfaces are approximated. Not a scan or a fitment tool.',
          'Volume indicatif sans textures, calculé sur l’appareil. Utilisez deux photos à hauteur égale, de face et de profil. Les surfaces cachées sont estimées. Ce volume ne permet pas de mesurer les pièces.',
        )}
      </p>
      {hull ? (
        <>
          <canvas
            ref={ref}
            className="volumeCanvas"
            width={880}
            height={440}
            onPointerDown={(e) => {
              drag.current = [e.clientX, e.clientY, angle, tilt]
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerMove={(e) => {
              if (!drag.current) return
              const [x, y, a, l] = drag.current
              turn((a + (e.clientX - x) * 0.012) % (2 * Math.PI))
              lift(Math.max(-0.55, Math.min(0.65, l + (e.clientY - y) * 0.008)))
            }}
            onLostPointerCapture={() => (drag.current = undefined)}
          />
          <label>
            {t('Rotate', 'Rotation')}
            <input
              type="range"
              min={-6.29}
              max={6.29}
              step={0.025}
              value={angle}
              onChange={(e) => turn(+e.target.value)}
            />
          </label>
          <label>
            {t('Tilt', 'Inclinaison')}
            <input
              type="range"
              min={-0.55}
              max={0.65}
              step={0.025}
              value={tilt}
              onChange={(e) => lift(+e.target.value)}
            />
          </label>
          <button onClick={() => store(undefined)}>{t('Change photos', 'Changer les photos')}</button>
        </>
      ) : (
        <>
          <div className="hullInputs">
            {[front, side].map((n, i) => (
              <div key={i}>
                <img src={selectedImage(views[n])} alt="" />
                <b>{i ? t('Side', 'Profil') : t('Front', 'Face')}</b>
                <Choice
                  aria-label={i ? t('Side', 'Profil') : t('Front', 'Face')}
                  value={n}
                  disabled={pending}
                  onValueChange={(v) => (i ? setSide : setFront)(+v)}
                >
                  {views.map((v, k) => (
                    <option value={k} key={k}>
                      {viewLabel(v, k, t)}
                    </option>
                  ))}
                </Choice>
              </div>
            ))}
          </div>
          <label className="row gap-2">
            <input
              type="checkbox"
              checked={left}
              disabled={pending}
              onChange={(e) => flip(e.target.checked)}
            />
            {t('Side photo faces left', 'Voiture tournée vers la gauche sur le profil')}
          </label>
          {front === side && (
            <small>{t('Choose two different views.', 'Choisissez deux vues différentes.')}</small>
          )}
          {error && (
            <p role="alert">
              {t(
                'Could not reconstruct. Check the angles and keep one complete car in frame.',
                'Reconstruction impossible. Vérifiez les angles et cadrez une seule voiture entière.',
              )}
            </p>
          )}
          <button className="primary" disabled={pending || front === side} onClick={carve}>
            {pending ? (
              <>
                <LoaderCircle className="rotor" />
                {t('Building volume…', 'Calcul du volume…')}
              </>
            ) : (
              t('Build volume locally', 'Calculer le volume en local')
            )}
          </button>
        </>
      )}
    </>
  )
}
