import { useStageJob } from './stageJob'
import { cabinStyles } from './interior'
import { ProviderMark } from './ProviderMark'
import { useEffect, useRef, useState } from 'react'
import { Check, LoaderCircle, ArrowRight } from 'lucide-react'
import type { Translate } from './options'
import { brief, references, selections } from './options'
import { batchAreas } from './Protection'
import { hasKey, generate, models, providers, typicalTime, type Provider, type Choice } from './ai'
import { composite, hasSelection } from './images'
import { type Project, type Version } from './storage'
import { builtins as exteriorStyles, fromStyle, recommend } from './styles'
import { snapshot } from './garage'
import { Tile } from './Tile'

type Job = { id: number; state: 'queued' | 'running' | 'failed' | 'done' | 'stopped'; result?: Version }
export function Explore({
  t,
  p,
  provider,
  model,
  connect,
  wait,
  busy,
  commit,
  choose,
}: {
  t: Translate
  p: Project
  provider: Provider
  model?: Choice
  connect: () => void
  wait: (v: boolean) => void
  busy: boolean
  commit: (v: Version) => void
  choose: (version: Version) => void
}) {
  const builtins = p.interior ? cabinStyles : exteriorStyles
  const draft = p.draft
  const canVary = !!draft && !!selections(draft, t).length
  const [vary, setVary] = useState(canVary)
  const [directions, setDirections] = useState([0, 1, 2])
  const variations = [
    [
      t('Factory', 'Origine'),
      'Give these changes a subtle factory option character with restrained forms.',
    ],
    [
      t('Performance', 'Performance'),
      'Give only these changes a motorsport character with crisp technical detailing.',
    ],
    [
      t('Touring', 'Tourisme'),
      'Give only these changes a sophisticated touring character with finely crafted materials.',
    ],
    [
      t('Concept', 'Concept'),
      'Give only these changes a bold concept-car character with striking sculptural details.',
    ],
  ]
  const [selected, set] = useState(() => (p.interior ? [0, 1, 2] : recommend(p.vehicle, t).indices))
  const [jobs, show] = useState<Job[]>([])
  const [error, warn] = useState('')
  const source = p.versions[p.index].image
  const stage = useStageJob()
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  const useDraft = !!draft && canVary && vary
  const ids = useDraft ? directions : selected
  const n = ids.length
  const images = useDraft ? [source, ...references(draft)] : [source]
  const unsupported = provider === 'openrouter' && !!model && model.max < images.length
  const empty = useDraft && draft.lines.length > 0 && !hasSelection(draft.lines)
  const full = p.versions.length + n > 100
  async function run() {
    if (!hasKey(provider)) return connect()
    if (active.current || busy || n < 3 || n > 4 || full || empty || unsupported || jobs.length) return
    const ctrl = new AbortController()
    active.current = ctrl
    wait(true)
    warn('')
    const queue: Job[] = ids.map((id) => ({ id, state: 'queued' }))
    const update = () => {
      show(queue.map((j) => ({ ...j })))
      const done = queue.filter((j) => j.result)
      stage({
        src: done.at(-1)?.result?.image ?? source,
        label: t('Variants', 'Variantes') + ' · ' + done.length + '/' + n,
        cancel: () => ctrl.abort(),
      })
    }
    update()
    let stop = false
    async function worker(masks: Awaited<ReturnType<typeof batchAreas>>) {
      while (!ctrl.signal.aborted && !stop) {
        const job = queue.find((j) => j.state === 'queued')
        if (!job) return
        job.state = 'running'
        update()
        try {
          const style = builtins[job.id]
          const recipe = useDraft ? draft : fromStyle(style)
          const lines = masks(recipe)
          if (lines.length && !hasSelection(lines)) throw Error()
          const prompt =
            brief({ ...recipe, lines }) +
            (useDraft
              ? '\n' +
                variations[job.id][1] +
                ' Respect the explicit selections and original vehicle identity.'
              : '')
          const result = await generate(
            provider,
            images,
            prompt,
            AbortSignal.any([ctrl.signal, AbortSignal.timeout(310000)]),
            model,
          )
          ctrl.signal.throwIfAborted()
          const image = await composite(source, result.image, lines, false, p.interior)
          ctrl.signal.throwIfAborted()
          job.result = {
            name: useDraft ? variations[job.id][0] : style.name,
            image,
            prompt,
            sourceIndex: p.index,
            recipe: {
              ...snapshot(recipe),
              ...(useDraft && {
                refinements: [variations[job.id][1], recipe.refinements]
                  .filter(Boolean)
                  .join(' ')
                  .slice(0, 360),
              }),
            },
            timing: result.timing,
          }
          commit(job.result)
          job.state = 'done'
        } catch {
          job.state = ctrl.signal.aborted ? 'stopped' : 'failed'
          stop = true
          if (!ctrl.signal.aborted)
            warn(
              t(
                'A render failed. Unsent requests stopped. Check your connection and credits.',
                'Un rendu a échoué. Envois restants interrompus. Vérifiez la connexion et les crédits.',
              ),
            )
        }
        update()
      }
    }
    try {
      const masks = p.interior
        ? () => (useDraft ? draft.lines : [])
        : useDraft && (draft.lines.length || draft.unrestricted)
          ? () => draft.lines
          : await batchAreas(
              source,
              p.protectedIndex === p.index ? p.vehicle?.protectedAreas : undefined,
            )
      if (!ctrl.signal.aborted)
        await Promise.all(Array.from({ length: provider === 'codex' ? 1 : 2 }, () => worker(masks)))
    } catch {
      warn(
        t(
          'Car outline uncertain. No image sent. Try a closer photo.',
          'Contour incertain. Aucun envoi. Essayez une photo plus proche.',
        ),
      )
    } finally {
      for (const job of queue) if (job.state === 'queued') job.state = 'stopped'
      update()
      active.current = null
      stage()
      wait(false)
    }
  }
  const labels = {
    running: t('Rendering…', 'Rendu…'),
    queued: t('Waiting', 'En attente'),
    done: t('Saved', 'Enregistré'),
    stopped: t('Stopped', 'Arrêté'),
    failed: t('Failed', 'Échec'),
  }
  return (
    <>
      {!jobs.length ? (
        <>
          {canVary && (
            <div className="featurePills">
              <button aria-pressed={vary} onClick={() => setVary(true)}>
                {t('Vary my build', 'Varier mes réglages')}
              </button>
              <button aria-pressed={!vary} onClick={() => setVary(false)}>
                {t('Compare styles', 'Comparer les styles')}
              </button>
            </div>
          )}
          {useDraft ? (
            <>
              <div className="reviewPics">
                {images.map((src, i) => (
                  <img key={i} alt="" src={src} />
                ))}
              </div>
              <strong>
                {selections(draft, t)
                  .map((x) => x.description)
                  .join(' · ')}
              </strong>
              <p>
                {t(
                  'Choose 3 or 4 interpretations of your selections. Each uses all the photos above.',
                  'Choisissez 3 ou 4 interprétations de vos réglages. Toutes les photos ci-dessus seront utilisées pour chacune.',
                )}
              </p>
              <div className="featurePills">
                {variations.map(([name], i) => (
                  <button
                    key={i}
                    aria-pressed={directions.includes(i)}
                    onClick={() =>
                      setDirections(
                        directions.includes(i) ? directions.filter((x) => x !== i) : [...directions, i],
                      )
                    }
                  >
                    {directions.includes(i) && <Check />}
                    {name}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="labIntro">
                <img src={source} alt="" />
                <div>
                  <b>{t('Select 3 or 4 styles', 'Sélectionnez 3 ou 4 styles')}</b>
                  <p>
                    {t(
                      'Each starts from this photo. Draft changes are excluded.',
                      'Chaque variante part de cette photo, sans les modifications en attente.',
                    )}
                  </p>
                </div>
              </div>
              <div className="lookGrid compact">
                {builtins.map((style, id) => (
                  <button
                    key={style.name}
                    aria-pressed={selected.includes(id)}
                    disabled={!selected.includes(id) && n === 4}
                    onClick={() =>
                      set(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
                    }
                  >
                    <Tile style={style} />
                    <strong>{style.name}</strong>
                    {selected.includes(id) && (
                      <i>
                        <Check />
                      </i>
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
          {useDraft && draft.unrestricted && (
            <p role="alert">
              {t(
                'Full image editing is on. The whole photo can change.',
                'Image entière sélectionnée. Toute la photo peut changer.',
              )}
            </p>
          )}
          {unsupported && (
            <p role="alert">
              {t(
                'This model accepts fewer photos. Remove a reference.',
                'Ce modèle accepte moins de photos. Retirez une référence.',
              )}
            </p>
          )}
          {empty && <p role="alert">{t('Empty selection', 'Sélection vide')}</p>}
          <div className="labFooter">
            <small>
              {hasKey(provider) && <ProviderMark id={provider} />}
              {hasKey(provider) ? providers[provider] + ' · ' + models[provider] + ' · ' : ''}
              {n}{' '}
              {t(
                'separate generations. Each can cost credits.',
                'générations distinctes. Chacune peut coûter des crédits.',
              )}
              {typicalTime(provider) ? ' ~' + typicalTime(provider) + ' s / ' + t('image', 'image') : ''}
            </small>
            {full && (
              <p role="alert">{t('Not enough free versions.', 'Pas assez de versions disponibles.')}</p>
            )}
            <button
              disabled={n < 3 || full || busy || empty || unsupported}
              className="primary"
              onClick={run}
            >
              {hasKey(provider)
                ? t('Generate ', 'Générer ') + n + t(' variants', ' variantes')
                : t('Connect AI', 'Connecter une IA')}
              <ArrowRight />
            </button>
          </div>
        </>
      ) : (
        <>
          <p role="status">
            {jobs.filter((j) => j.result).length} / {n} ·{' '}
            {busy
              ? t('Creating variants…', 'Création des variantes…')
              : t(
                  'Saved in Versions. Pick a result to continue.',
                  'Dans Versions. Choisissez un rendu pour continuer.',
                )}
          </p>
          <div className="resultsGrid">
            {jobs.map((job) => (
              <button key={job.id} disabled={busy || !job.result} onClick={() => choose(job.result!)}>
                <div className="renderPhoto">
                  <img src={job.result?.image || source} alt="" />
                  {job.state === 'running' && <div className="scan" />}
                </div>
                <strong>{useDraft ? variations[job.id][0] : builtins[job.id].name}</strong>
                <small>
                  {job.state === 'running' && <LoaderCircle className="rotor" />}
                  {labels[job.state]} {job.result?.timing?.seconds && job.result.timing.seconds + ' s'}
                </small>
              </button>
            ))}
          </div>
          {busy ? (
            <button onClick={() => active.current?.abort()}>
              {t('Stop generation', 'Arrêter la génération')}
            </button>
          ) : (
            <button
              onClick={() => {
                show([])
                warn('')
              }}
            >
              {t('Back to choices', 'Revoir les choix')}
            </button>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  )
}
