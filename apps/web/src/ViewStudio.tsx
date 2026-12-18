import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Camera,
  Car,
  ClipboardPaste,
  ChevronLeft,
  ChevronRight,
  Check,
  Images,
  LoaderCircle,
  Plus,
  Trash2,
  Play,
  Settings2,
  Layers,
} from 'lucide-react'
import { pasteKey, selectionError, useMediaInput } from './useMediaInput'
import { maxViews, type Project } from './storage'
import { photoAccept, collect, positions, selectedImage, viewLabel, viewsOf, withViews } from './views'
import { CarSeat } from './PhotoType'
import { isMovie } from './viewVideo'
import { Choice } from './Choice'
import { type Translate } from './options'
import type { Choice as Model, Provider } from './ai'
import { SyncViews } from './SyncViews'
import { unprepared } from './SceneBatch'
import { scenes } from './Scene'
import { Showroom } from './Showroom'
export type ViewMode = 'grid' | 'show' | 'sync' | 'edit' | 'guide' | 'volume' | 'missing' | 'from'
export type Shared = {
  p: Project
  t: Translate
  busy: boolean
  wait: (v: boolean) => void
  update: (p: Project) => void
  provider: Provider
  model?: Model
  connect: () => void
}
export function ViewControl({
  disabled,
  p,
  t,
  open,
  move,
}: {
  p: Project
  t: Translate
  disabled: boolean
  open: () => void
  move: (n: number) => void
}) {
  const count = (p.others?.length ?? 0) + 1,
    i = p.activeView ?? 0
  const label = t('Views', 'Vues')
  return (
    <div className="viewSwitch glass">
      {count > 1 && (
        <button
          disabled={disabled}
          aria-label={t('Previous view', 'Vue précédente')}
          data-tip={t('Previous view', 'Vue précédente')}
          onClick={() => move((i + count - 1) % count)}
        >
          <ChevronLeft />
        </button>
      )}
      <button
        className="openViews"
        disabled={disabled}
        aria-label={label}
        data-tip={count === 1 ? t('Add views', 'Ajouter des vues') : viewLabel(p, i, t)}
        onClick={open}
      >
        <Images />
        <span>{label}</span>
        {count > 1 ? (
          <b>
            {i + 1}/{count}
          </b>
        ) : (
          <Plus />
        )}
      </button>
      {count > 1 && (
        <button
          disabled={disabled}
          aria-label={t('Next view', 'Vue suivante')}
          data-tip={t('Next view', 'Vue suivante')}
          onClick={() => move((i + 1) % count)}
        >
          <ChevronRight />
        </button>
      )}
    </div>
  )
}
export function ViewStudio(
  props: Shared & {
    go: (p: Project) => void
    start: ViewMode
    active: boolean
    saveRender?: () => void
    prepare?: () => void
  },
) {
  const { p, t, busy, wait, go, update, start } = props
  const [from, setFrom] = useState<number>()
  const [mode, setMode] = useState(start),
    [error, warn] = useState(''),
    [deleting, remove] = useState<number>()
  const file = useRef<HTMLInputElement>(null),
    camera = useRef<HTMLInputElement>(null)
  const reader = useRef<AbortController | null>(null)
  const all = viewsOf(p),
    current = p.activeView ?? 0,
    room = maxViews - all.length
  const missing = mode === 'missing'
  const needCabin = !p.interior
  const names = positions(t)
  const next = () => names.findIndex((_, i) => !all.some((v) => v.angle === i))
  const [step, guide] = useState(next)
  const root = useRef<HTMLDivElement>(null)
  function change(next: ViewMode) {
    warn('')
    remove(undefined)
    if (next !== 'sync') setFrom(undefined)
    setMode(next)
    if (root.current) root.current.closest('.modal')!.scrollTop = 0
  }
  useEffect(() => () => reader.current?.abort(), [])
  async function add(files: File[], guided = false) {
    if (!files.length || busy || reader.current) return
    if (missing && files.some(isMovie))
      return warn(t('Choose a photo for this view.', 'Choisissez une photo pour cette vue.'))
    const problem = selectionError(files, room, t)
    if (problem) return warn(problem)
    const ctrl = new AbortController()
    reader.current = ctrl
    wait(true)
    warn('')
    try {
      const fresh = await collect(files, room, ctrl.signal)
      if (missing) {
        const views = fresh.map((view) => ({ ...view, interior: needCabin }))
        go(withViews(p, [...all, ...views], all.length))
        return
      }
      if (guided) {
        fresh[0].angle = step
        fresh[0].interior = false
      }
      const added = [...all, ...fresh]
      update(withViews(p, added))
      const remaining = names.findIndex((_, i) => !added.some((v) => v.angle === i))
      guide(remaining)
      if (!guided || remaining < 0 || added.length === maxViews) change('grid')
    } catch {
      if (!ctrl.signal.aborted)
        warn(
          t(
            'Check the format and number of photos (25 MB each). A video requires room for two views.',
            'Vérifiez le nombre et le format des photos (25 Mo par photo). Une vidéo nécessite deux places.',
          ),
        )
    } finally {
      reader.current = null
      wait(false)
    }
  }
  const { dragging, paste } = useMediaInput(
    props.active && (mode === 'grid' || (missing && room > 0)) && !busy,
    file,
    add,
    warn,
    t,
  )
  useEffect(() => {
    if (error) root.current?.closest('.modal')?.scrollTo(0, 0)
  }, [error])
  function move(i: number, n: number) {
    remove(undefined)
    const copy = all.slice()
    const here = copy[current]
    copy.splice(n, 0, ...copy.splice(i, 1))
    update(withViews(p, copy, copy.indexOf(here)))
  }
  const remainingScenes = p.defaultScene ? unprepared(p).length : 0
  const sameType = all.some((v, i) => i !== current && !!v.interior === !!p.interior)
  const title = {
    grid: '',
    from: t('Choose a look', 'Choisir un style'),
    missing: needCabin ? t('Interior', 'Intérieur') : t('Exterior', 'Extérieur'),
    edit: t('Organize', 'Organiser'),
    guide: t('Guided capture', 'Prise de vue guidée'),
    show: 'Showroom',
    sync: t('Apply to other views', 'Appliquer aux vues'),
    volume: t('3D study · Experimental', 'Étude 3D · Expérimental'),
  }
  return (
    <div className="viewsPanel" data-dragging={dragging} ref={root}>
      {mode !== 'grid' && (
        <div className="viewBar">
          <button
            className="plain"
            disabled={busy}
            onClick={() => change(mode === 'volume' ? 'show' : 'grid')}
          >
            <ArrowLeft />
            {mode === 'volume' ? 'Showroom' : t('Views', 'Vues')}
          </button>
          <b>{title[mode]}</b>
        </div>
      )}
      <input
        ref={file}
        type="file"
        multiple
        hidden
        accept={missing ? 'image/*' : photoAccept}
        onChange={(e) => {
          void add(Array.from(e.target.files ?? []))
          e.target.value = ''
        }}
      />
      <input
        ref={camera}
        type="file"
        hidden
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          void add(Array.from(e.target.files ?? []), true)
          e.target.value = ''
        }}
      />
      {error && <p role="alert">{error}</p>}
      {reader.current ? (
        <div className="viewLine" role="status">
          <LoaderCircle className="rotor" />
          {t('Preparing views…', 'Préparation des vues…')}
          <button onClick={() => reader.current?.abort()}>{t('Cancel', 'Annuler')}</button>
        </div>
      ) : missing ? (
        <div className="missingView">
          {needCabin ? <CarSeat /> : <Car />}
          <strong>
            {needCabin
              ? t('No interior photos yet', 'Aucune photo de l’habitacle')
              : t('No exterior photos yet', 'Aucune photo extérieure')}
          </strong>
          {room > 0 ? (
            <>
              <p>
                {needCabin
                  ? t(
                      'Add a photo of the seats, dashboard or steering wheel to edit the interior.',
                      'Ajoutez une photo des sièges, du tableau de bord ou du volant pour modifier l’habitacle.',
                    )
                  : t(
                      'Add a photo showing the whole car to edit the exterior.',
                      'Ajoutez une photo de la voiture en entier pour modifier l’extérieur.',
                    )}
              </p>
              <button className="primary" onClick={() => file.current?.click()}>
                <Plus />
                {needCabin
                  ? t('Add interior photos', 'Ajouter des photos intérieures')
                  : t('Add exterior photos', 'Ajouter des photos extérieures')}
              </button>
              <div className="viewLine">
                <button className="captureMissing" onClick={() => camera.current?.click()}>
                  <Camera />
                  {t('Take a photo', 'Prendre une photo')}
                </button>
                <button className="pastePhoto" onClick={paste}>
                  <ClipboardPaste />
                  {t('Paste', 'Coller')}
                  <kbd>{pasteKey} + V</kbd>
                </button>
              </div>
              <small>
                {t(
                  'You can also drop photos here. No AI request on import.',
                  'Vous pouvez aussi déposer des photos ici. Aucun envoi à l’IA.',
                )}
              </small>
            </>
          ) : (
            <p>
              {t(
                'All 12 views are in use. Correct a photo type or free up a slot in Organize.',
                'Les 12 vues sont utilisées. Corrigez un type de photo ou libérez une place dans Organiser.',
              )}
            </p>
          )}
          <button className="plain" onClick={() => change('edit')}>
            <Settings2 />
            {room
              ? t('Correct a photo type', 'Corriger le type d’une photo')
              : t('Organize views', 'Organiser les vues')}
          </button>
        </div>
      ) : mode === 'from' ? (
        <>
          <p>
            {t(
              'Select a saved look from another angle. You can review the target views before rendering.',
              'Choisissez un rendu enregistré sous un autre angle. Vous pourrez vérifier les vues avant de lancer le rendu.',
            )}
          </p>
          <div className="viewGrid lookSources">
            {all.map((v, i) =>
              i !== current && !!v.interior === !!p.interior && v.versions[v.index].recipe ? (
                <button
                  key={i}
                  onClick={() => {
                    setFrom(i)
                    change('sync')
                  }}
                >
                  <img src={selectedImage(v)} alt="" />
                  <span>{viewLabel(v, i, t)}</span>
                  <small>{v.versions[v.index].name}</small>
                </button>
              ) : null,
            )}
          </div>
        </>
      ) : mode === 'sync' ? (
        <SyncViews
          {...props}
          p={from === undefined ? p : withViews(p, all, from)}
          initialTarget={from === undefined ? undefined : current}
          update={
            from === undefined ? update : (next) => update(withViews(next, viewsOf(next), current))
          }
          done={() => change('grid')}
        />
      ) : mode === 'show' || mode === 'volume' ? (
        <Showroom {...props} mode={mode} volume={() => change('volume')} />
      ) : mode === 'guide' ? (
        <>
          <div className="captureGuide">
            <div className="orbit">
              <svg viewBox="0 0 90 170" aria-hidden="true">
                <rect x="7" y="4" width="76" height="162" rx="25" />
                <path d="M14 48Q45 33 76 48L69 69Q45 61 21 69ZM21 111Q45 117 69 111L75 136Q45 146 15 136Z" />
                <path d="M13 57L18 73V108L13 127ZM77 57L72 73V108L77 127Z" />
                <path d="M15 22L28 17M75 22L62 17" />
              </svg>
              {names.map((s, i) => (
                <button
                  key={i}
                  style={{
                    left: 50 - 41 * Math.sin((i * Math.PI) / 4) + '%',
                    top: 50 - 41 * Math.cos((i * Math.PI) / 4) + '%',
                  }}
                  aria-label={s}
                  aria-pressed={i === step}
                  disabled={all.some((v) => v.angle === i)}
                  onClick={() => guide(i)}
                >
                  {all.some((v) => v.angle === i) ? <Check /> : i + 1}
                </button>
              ))}
            </div>
            <div>
              <h3>{names[step]}</h3>
              <p>
                {t(
                  'Follow the dot or choose another angle. Keep the whole car in frame at the same distance.',
                  'Suivez le point ou choisissez un autre angle. Gardez la voiture entière dans le cadre, à distance constante.',
                )}
              </p>
              <p>
                {t(
                  'The headlights are at the top. You can finish at any time.',
                  'Les phares sont en haut. Terminez quand vous voulez.',
                )}
              </p>
              <button className="primary" onClick={() => camera.current?.click()}>
                <Camera />
                {t('Take photo', 'Prendre une photo')}
              </button>
            </div>
          </div>
          <button onClick={() => change('grid')}>{t('Done', 'Terminer')}</button>
        </>
      ) : mode === 'edit' ? (
        <>
          <p>
            {t(
              'Choose exterior, interior or a specific exterior angle for each photo.',
              'Choisissez extérieur, intérieur ou un angle extérieur pour chaque photo.',
            )}
          </p>
          {all.map((v, i) => (
            <div className="manageView" key={i}>
              <img src={selectedImage(v)} alt={viewLabel(v, i, t)} />
              <Choice
                aria-label={t('Angle ', 'Angle ') + (i + 1)}
                value={v.interior ? 'interior' : (v.angle ?? '')}
                onValueChange={(n) => {
                  const copy = all.slice()
                  const interior = n === 'interior'
                  const different = interior !== !!v.interior
                  if (
                    different &&
                    (v.draft || Object.keys(v.drafts ?? {}).length) &&
                    !confirm(
                      t(
                        'Switch tools and clear this draft? Versions stay saved.',
                        'Changer d’outils et effacer ce brouillon ? Les versions restent enregistrées.',
                      ),
                    )
                  )
                    return
                  copy[i] = {
                    ...v,
                    angle: interior || n === '' ? undefined : +n,
                    interior,
                    ...(different && {
                      draft: undefined,
                      drafts: undefined,
                      areas: undefined,
                      protectedIndex: undefined,
                    }),
                  }
                  update(withViews(p, copy))
                }}
              >
                <option value="">{t('Exterior', 'Extérieur')}</option>
                <option value="interior">{t('Interior', 'Intérieur')}</option>
                {names.map((name, j) => (
                  <option value={j} key={j} disabled={all.some((w, k) => k !== i && w.angle === j)}>
                    {name}
                  </option>
                ))}
              </Choice>
              <button
                aria-label={t('Move earlier', 'Avancer')}
                data-tip={t('Move earlier', 'Avancer')}
                disabled={!i}
                onClick={() => move(i, i - 1)}
              >
                <ChevronLeft />
              </button>
              <button
                aria-label={t('Move later', 'Reculer')}
                data-tip={t('Move later', 'Reculer')}
                disabled={i === all.length - 1}
                onClick={() => move(i, i + 1)}
              >
                <ChevronRight />
              </button>
              <button
                aria-label={t('Delete view', 'Supprimer la vue')}
                data-tip={t('Delete view', 'Supprimer la vue')}
                disabled={all.length === 1}
                onClick={() => remove(i)}
              >
                <Trash2 />
              </button>
              {deleting === i && (
                <div className="viewLine" role="alert">
                  {t('Delete this view and all its versions?', 'Supprimer cette vue et ses versions ?')}
                  <button onClick={() => remove(undefined)}>{t('Cancel', 'Annuler')}</button>
                  <button
                    className="danger"
                    onClick={() => {
                      const keep = all.filter((_, k) => k !== i)
                      update(withViews(p, keep, Math.max(0, keep.indexOf(all[current]))))
                      remove(undefined)
                    }}
                  >
                    {t('Delete', 'Supprimer')}
                  </button>
                </div>
              )}
            </div>
          ))}
          <button className="primary" onClick={() => change('grid')}>
            {t('Done', 'Terminer')}
          </button>
        </>
      ) : (
        <>
          <div className="viewBar">
            <b>
              {p.title} · {all.length}/{maxViews}
            </b>
            <button className="plain" onClick={() => change('edit')}>
              <Settings2 />
              {t('Organize', 'Organiser')}
            </button>
          </div>
          {all.length > 1 && (
            <div className="viewScope">
              <small>
                {props.saveRender
                  ? t(
                      'This draft stays with its photo. Save a version to apply it to other views.',
                      'Ce brouillon reste lié à sa photo. Enregistrez une version pour l’appliquer aux autres vues.',
                    )
                  : t(
                      'Edits affect one view. Showroom compares each saved view with its original.',
                      'Chaque vue se modifie séparément. Le Showroom compare chaque vue enregistrée à son original.',
                    )}
              </small>
              {props.saveRender && (
                <button className="primary" onClick={props.saveRender}>
                  {t('Save version', 'Enregistrer la version')}
                </button>
              )}
            </div>
          )}
          <div className="viewGrid">
            {all.map((v, i) => (
              <button key={i} aria-pressed={i === current} onClick={() => go(withViews(p, all, i))}>
                <img src={selectedImage(v)} alt="" />
                <span>
                  {i === current && <Check />}
                  {viewLabel(v, i, t)}
                </span>
                <small>{v.versions[v.index].name}</small>
              </button>
            ))}
            {room > 0 && (
              <button className="addView" onClick={() => file.current?.click()}>
                <Plus />
                {dragging
                  ? t('Drop to add views', 'Déposez pour ajouter des vues')
                  : t('Add photos or video', 'Ajouter des photos ou une vidéo')}
              </button>
            )}
          </div>
          {room > 0 && (
            <div className="viewLine viewInputs">
              <button className="pastePhoto" onClick={paste}>
                <ClipboardPaste />
                {t('Paste', 'Coller')}
                <kbd>{pasteKey} + V</kbd>
              </button>
              {next() >= 0 && (
                <button
                  onClick={() => {
                    guide(next())
                    change('guide')
                  }}
                >
                  <Camera />
                  {t('Guided capture', 'Prise de vue guidée')}
                </button>
              )}
              <small>
                {t(
                  'Drop photos or a walkaround video here (2–120 s, 250 MB max). No AI request on import.',
                  'Déposez ici des photos ou une vidéo du tour de la voiture (2–120 s, 250 Mo max). Aucun envoi à l’IA.',
                )}
              </small>
            </div>
          )}
          {!!remainingScenes && !!p.defaultScene && !props.saveRender && (
            <div className="viewScope">
              <small>
                {t(
                  'Apply the background to untouched views, including interiors. One AI request per photo. Credits may apply.',
                  'Appliquer le décor aux vues intactes, habitacles compris. Un rendu IA par photo, potentiellement payant.',
                )}
              </small>
              <button onClick={props.prepare ?? props.connect}>
                {props.prepare ? scenes(t)[p.defaultScene][0] : t('Connect AI', 'Connecter une IA')} ·{' '}
                {remainingScenes}
              </button>
            </div>
          )}
          {all.length > 1 && (
            <>
              <div className="viewActions">
                <button className="showOpen" onClick={() => change('show')}>
                  <Play />
                  Showroom
                </button>
                <button
                  className="primary syncOpen"
                  disabled={!!props.saveRender || !p.versions[p.index].recipe || !sameType}
                  onClick={() => change('sync')}
                >
                  <Layers />
                  {t('Apply to other views', 'Appliquer aux vues')}
                </button>
              </div>
              <small>
                {!sameType
                  ? t(
                      'Add another view of the same type to apply this look.',
                      'Ajoutez une autre vue du même type pour reprendre ce style.',
                    )
                  : !props.saveRender && !p.versions[p.index].recipe
                    ? t(
                        'Select a saved render to apply its look to other angles.',
                        'Choisissez un rendu enregistré pour appliquer son style aux autres angles.',
                      )
                    : t(
                        'Apply to other views lets you choose matching angles. Each new render may cost credits.',
                        '« Appliquer aux vues » permet de choisir les angles du même type. Chaque nouveau rendu peut coûter des crédits.',
                      )}
              </small>
            </>
          )}
        </>
      )}
    </div>
  )
}
