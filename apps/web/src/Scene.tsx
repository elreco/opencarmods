import { useStageJob } from './stageJob'
import { ProviderMark } from './ProviderMark'
import { sceneOutline } from './Protection'
import { useEffect, useRef, useState } from 'react'
import { Brush, Eraser, Undo2, RefreshCw, LoaderCircle, ArrowRight } from 'lucide-react'
import { Choice } from './Choice'
import { canvas, resize, drawMask, type Stroke } from './images'
import { hasKey, generate, models, providers, type Choice as Model, type Provider } from './ai'
import type { Translate } from './options'
import './scene.css'

export function scenes(t: Translate) {
  return [
    [t('Original background', 'Décor d’origine'), ''],
    [
      t('Private garage', 'Garage privé'),
      'a premium private garage with warm linear ceiling lights, dark concrete walls and a dry, rough, matte charcoal concrete floor. Use only soft neutral contact shadows on the floor, no floor reflections, mirror images, glossy patches or colored light spill from the paint',
    ],
    [
      t('Photo studio', 'Studio photo'),
      'a minimalist photographic studio with a seamless matte light grey cyclorama and a non-reflective floor and soft studio lights',
    ],
    [
      t('City at night', 'Ville de nuit'),
      'a quiet city street at blue hour with soft architectural lighting and distant buildings',
    ],
    [
      t('Mountain road', 'Route de montagne'),
      'a dry scenic mountain turnout, asphalt in the foreground and distant alpine peaks in daylight',
    ],
  ]
}
export async function renderScene(
  src: string,
  preserve: HTMLCanvasElement | null,
  id: number,
  t: Translate,
  provider: Provider,
  model: Model | undefined,
  signal: AbortSignal,
  interior = false,
) {
  const names = scenes(t)
  const prompt = interior
    ? 'Edit this exact interior photograph. The vehicle is now in ' +
      names[id][1] +
      '. Replace only the surroundings visible through windows, windshield, mirrors, open doors and gaps around the vehicle. Remove traces of the old location, including its ground outside the door sill. Match the new environment in glass reflections and ambient light. ' +
      'Preserve the exact camera position, crop, perspective, focus and all vehicle details, including seats, stitching, harnesses, roll cage, dashboard, screens, wheel, pillars, glass edges, door frames, paint, badges and lettering. Do not recolor or redesign the cabin. Do not add a window, door or opening. If no outside area is visible, adjust only ambient light and reflections. Do not zoom out, show a different angle, add people or another vehicle.'
    : preserve
      ? 'Replace ONLY the environment around the existing car with ' +
        names[id][1] +
        '. Render the complete car and every visible tire with clean, realistic edges. Remove any listing banners outside the car. Keep every detail, framing, position, silhouette, scale, camera angle, perspective and light on the vehicle unchanged. Match the environment lighting to the original car. Realistic contact shadows below the same tires. No other cars, people, text or logos.'
      : 'Rephotograph the exact car in this image in ' +
        names[id][1] +
        '. Change only the surroundings and their lighting effects. Lock the camera, crop, perspective, vehicle position, scale and silhouette to the source. Keep all visible tires complete and in the same positions. Preserve the actual paint color, body panels, trim, wheels, glass, cabin, lights, badges, plate lettering and modifications. Do not redesign any part. ' +
        'Relight the existing surfaces as one photograph. Replace reflections of the previous location on the hood, roof, windows, mirrors and trim with reflections of the new light sources following the panel curvature. Match exposure and white balance. Ground each tire with tight contact shadows and a natural underbody shadow. Keep the ground dry and non-reflective. Remove listing banners outside the car. No halos, double edges, extra vehicles, people or added text.'
  const result = await generate(
    provider,
    [src],
    prompt,
    AbortSignal.any([signal, AbortSignal.timeout(310000)]),
    model,
  )
  signal.throwIfAborted()
  const original = await resize(src),
    background = await resize(result.image)
  const out = canvas(original.width, original.height),
    ctx = out.getContext('2d')!
  ctx.drawImage(background, 0, 0, out.width, out.height)
  // A manual background edit explicitly promises to restore the green pixels.
  // During automatic placement the model's light and reflections must survive.
  if (preserve) {
    const fg = original.getContext('2d')!
    fg.globalCompositeOperation = 'destination-in'
    fg.drawImage(preserve, 0, 0, out.width, out.height)
    ctx.drawImage(original, 0, 0)
  }
  signal.throwIfAborted()
  return {
    image: out.toDataURL('image/png'),
    name: names[id][0],
    prompt,
    timing: result.timing,
    sceneId: id,
  }
}
export function Scene({
  t,
  src,
  interior,
  parent,
  project,
  id,
  setId,
  provider,
  model,
  connect,
  save,
  busy,
  wait,
}: {
  t: Translate
  src: string
  interior: boolean
  parent?: string
  project: string
  id: number
  setId: (n: number) => void
  provider: Provider
  model?: Model
  connect: () => void
  save: (
    image: string,
    name: string,
    prompt: string,
    timing?: { model: string; seconds: number },
  ) => void
  busy: boolean
  wait: (v: boolean) => void
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const stage = useStageJob()
  const active = useRef<AbortController | null>(null)
  const stroke = useRef<Stroke | null>(null)
  const [base, setBase] = useState<HTMLCanvasElement>()
  const [loading, setLoading] = useState(!interior)
  const [attempt, retry] = useState(0)
  const [reason, fail] = useState('')
  const [lines, setLines] = useState<Stroke[]>(() => {
    try {
      const data = JSON.parse(sessionStorage.getItem('sceneEdit') || 'null')
      if (data?.project === project && Array.isArray(data.lines)) return data.lines
    } catch {
      /* The original is available in the garage. */
    }
    return []
  })
  useEffect(() => {
    try {
      sessionStorage.setItem('sceneEdit', JSON.stringify({ project, id, lines }))
    } catch {
      /* Storage is optional for cutout recovery. */
    }
  }, [project, id, lines])
  const [editing, adjust] = useState(false)
  const [erase, setErase] = useState(false)
  const [width, size] = useState(3)
  const [message, error] = useState('')
  const [decoded, decode] = useState(false)
  const [valid, validate] = useState(false)
  const names = scenes(t)
  useEffect(() => {
    if (interior) return () => active.current?.abort()
    let stale = false
    setLoading(true)
    setBase(undefined)
    validate(false)
    fail('')
    sceneOutline(src, parent)
      .then((mask) => {
        if (!stale) setBase(mask)
      })
      .catch((e) => {
        if (!stale) fail(e.message)
      })
      .finally(() => {
        if (!stale) setLoading(false)
      })
    return () => {
      stale = true
      active.current?.abort()
    }
  }, [src, parent, attempt, interior])
  function paint(all: Stroke[]) {
    const c = ref.current!
    drawMask(c, all, base)
  }
  useEffect(() => {
    if (!decoded || loading || !ref.current) return
    paint(lines)
    const test = canvas(96, 96),
      ctx = test.getContext('2d')!
    ctx.drawImage(ref.current, 0, 0, 96, 96)
    const pixels = ctx.getImageData(0, 0, 96, 96).data
    let n = 0
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 127) n++
    validate(!!base && n > 30 && n < 96 * 96 * 0.99)
  }, [lines, base, loading, decoded])
  function position(e: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const r = e.currentTarget.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
  }
  async function run() {
    if (!hasKey(provider)) return connect()
    if (active.current || loading || (!interior && (!valid || !ref.current))) return
    const ctrl = new AbortController()
    active.current = ctrl
    stage({ src, label: scenes(t)[id][0], cancel: () => ctrl.abort() })
    wait(true)
    error('')
    try {
      const result = await renderScene(
        src,
        interior ? null : ref.current,
        id,
        t,
        provider,
        model,
        ctrl.signal,
        interior,
      )
      if (!ctrl.signal.aborted) save(result.image, result.name, result.prompt, result.timing)
    } catch {
      if (!ctrl.signal.aborted)
        error(
          t(
            'Could not render the scene. Check the connection and credits.',
            'Rendu impossible. Vérifiez la connexion et les crédits.',
          ),
        )
    } finally {
      active.current = null
      stage()
      wait(false)
    }
  }
  return (
    <div className="sceneFlow">
      <Choice
        aria-label={t('Background', 'Décor')}
        value={id}
        onValueChange={(v) => setId(+v)}
        disabled={busy}
      >
        {names.slice(1).map(([label], i) => (
          <option key={i} value={i + 1}>
            {label}
          </option>
        ))}
      </Choice>
      <div className="scenePhoto">
        <img
          src={src}
          alt={t('Car to preserve', 'Voiture à conserver')}
          onLoad={(e) => {
            if (interior) return
            const c = ref.current!
            c.width = e.currentTarget.naturalWidth
            c.height = e.currentTarget.naturalHeight
            decode(true)
          }}
        />
        {!interior && (
          <canvas
            ref={ref}
            className={editing ? 'adjusting' : ''}
            style={{ opacity: busy ? 0 : editing ? 0.46 : 0.26 }}
            onPointerDown={(e) => {
              if (!editing || loading || busy || !e.isPrimary) return
              e.currentTarget.setPointerCapture(e.pointerId)
              stroke.current = { points: [position(e)], width: width / 100, erase }
              paint([...lines, stroke.current])
            }}
            onPointerMove={(e) => {
              if (stroke.current && e.isPrimary) {
                stroke.current.points.push(position(e))
                paint([...lines, stroke.current])
              }
            }}
            onLostPointerCapture={() => {
              if (stroke.current) setLines([...lines, stroke.current])
              stroke.current = null
            }}
          />
        )}
        {(busy || loading) && (
          <div className="previewProcess">
            <div />
            <i />
            <b role="status">
              <LoaderCircle className="rotor" />
              {busy
                ? t('Creating the scene…', 'Création du décor…')
                : t('Finding your car…', 'Repérage de la voiture…')}
            </b>
          </div>
        )}
      </div>
      {busy ? (
        <button onClick={() => active.current?.abort()}>{t('Cancel', 'Annuler')}</button>
      ) : (
        <>
          {interior ? (
            <p>
              {t(
                'The AI will update the view through the windows and open doors, including reflections. Cabin details may vary.',
                'L’IA adapte le décor visible par les vitres et les portes ouvertes, ainsi que les reflets. Certains détails de l’habitacle peuvent varier.',
              )}
            </p>
          ) : (
            !loading && (
              <div className="sceneStatus">
                <p role="status">
                  {!base
                    ? reason === 'Detector unavailable' || reason === 'Detection timeout'
                      ? t(
                          'Detector unavailable. Retry without using credits.',
                          'Détecteur indisponible. Réessayez sans frais.',
                        )
                      : t(
                          'Could not isolate one car. Retry or use another photo.',
                          'Impossible d’isoler une voiture. Réessayez ou changez de photo.',
                        )
                    : !valid
                      ? t(
                          'Reset the adjustments to restore the outline.',
                          'Réinitialisez les retouches pour restaurer le contour.',
                        )
                      : editing
                        ? t('The area in green stays unchanged.', 'La zone verte reste intacte.')
                        : lines.length
                          ? t(
                              'Custom protection · The green area stays unchanged.',
                              'Protection ajustée · La zone verte reste intacte.',
                            )
                          : t(
                              'Auto protection · Green keeps the original. Edges blend into the scene.',
                              'Protection auto · Le vert conserve l’original. Les contours se fondent dans le décor.',
                            )}
                </p>
                {!base ? (
                  <button onClick={() => retry((n) => n + 1)}>
                    <RefreshCw />
                    {t('Retry', 'Réessayer')}
                  </button>
                ) : (
                  <button aria-expanded={editing} onClick={() => adjust(!editing)}>
                    {editing ? t('Done', 'Terminer') : t('Adjust', 'Ajuster')}
                  </button>
                )}
              </div>
            )
          )}
          {base && editing && (
            <div className="sceneTools row gap-2">
              <button
                disabled={loading}
                className={!erase ? 'sel' : ''}
                title={t('Protect', 'Protéger')}
                onClick={() => setErase(false)}
              >
                <Brush />
                {t('Protect', 'Protéger')}
              </button>
              <button
                disabled={loading}
                className={erase ? 'sel' : ''}
                title={t('Erase', 'Gommer')}
                onClick={() => setErase(true)}
              >
                <Eraser />
              </button>
              <input
                type="range"
                min=".5"
                step=".5"
                max="18"
                aria-label={t('Brush size', 'Taille du pinceau')}
                value={width}
                onChange={(e) => size(+e.target.value)}
              />
              <button
                disabled={!lines.length}
                onClick={() => setLines(lines.slice(0, -1))}
                title={t('Undo', 'Annuler')}
              >
                <Undo2 />
              </button>
              <button
                disabled={!lines.length}
                onClick={() => setLines([])}
                title={t('Reset selection', 'Réinitialiser la sélection')}
              >
                <RefreshCw />
              </button>
            </div>
          )}
          <small>
            {hasKey(provider) && <ProviderMark id={provider} />}
            {hasKey(provider)
              ? providers[provider] +
                ' · ' +
                (model?.name && provider === 'openrouter' ? model.name : models[provider]) +
                ' · '
              : ''}
            {t(
              'One AI request with the whole photo. Charges may apply. The original stays in Versions.',
              'Un envoi de la photo entière à l’IA, potentiellement payant. L’original reste dans Versions.',
            )}
          </small>
          {message && <p role="alert">{message}</p>}
          <button className="primary" disabled={(!interior && !valid) || loading} onClick={run}>
            {!hasKey(provider)
              ? t('Connect AI', 'Connecter une IA')
              : t('Generate background', 'Générer le décor')}
            <ArrowRight />
          </button>
        </>
      )}
    </div>
  )
}
