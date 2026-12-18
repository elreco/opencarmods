import { ViewStudio, ViewControl, type ViewMode } from './ViewStudio'
import { photoAccept, viewsOf, withViews } from './views'
import { GarageDetails } from './GarageDetails'
import { sheet, replay, snapshot } from './garage'
import { StyleLab, type Mode } from './StyleLab'
import { PanelsTopLeft, Images } from 'lucide-react'
import { type Build } from './options'
import { typicalTime } from './ai'
import { type Version } from './storage'
import { Protection, useProtection } from './Protection'
import { Scene } from './Scene'
import { VersionMenu } from './VersionMenu'
import { Choice as ChoiceField } from './Choice'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import * as Dialog from '@radix-ui/react-dialog'
import { motion } from 'motion/react'
import {
  Undo2,
  Redo2,
  Upload,
  ChevronDown,
  Download,
  Check,
  Plus,
  ChevronRight,
  RotateCcw,
  Plug,
  PlugZap,
  ListChecks,
  PencilLine,
  Share2,
  FolderOpen,
  ImagePlus,
  Camera,
  Trash2,
  Copy,
  Heart,
  CircleHelp,
  Aperture,
  ArrowRight,
  Save,
  Warehouse,
  ShoppingBag,
  BookOpen,
  Link2,
  Box,
  Pipette,
  LoaderCircle,
  X,
  Globe,
  Columns2,
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/manrope/index.css'

import './styles.css'
import './fields.css'
import './styleLab.css'
import { projects, archive, uid, demo, useLang, type Project } from './storage'
import { RenderProgress } from './RenderProgress'
import { useQuickPreview } from './useQuickPreview'
import { Wheel } from './Automotive'
import { Canvas } from './Canvas'
import { PhotoImport, usePhotoImport } from './PhotoImport'
import { Connections } from './Connections'
import { modelName } from './modelOptions'
import { PartsStudio, type Section } from './PartsStudio'
import type { Listing } from './catalog'
import {
  brief,
  references,
  partName,
  categories,
  controls,
  normalized,
  parentTool,
  targetFor,
  colors,
  names,
  targets,
  selections,
  type Settings,
} from './options'
import { hasSelection, redact, save, readPhoto, exported, composite } from './images'
import {
  models,
  generate,
  estimate,
  keys,
  providers,
  callback,
  desktop,
  restoreAccess,
  hasKey,
  claudeRouter,
  catalog,
  type Provider,
  type Choice,
} from './ai'

import './views.css'
const bodyTargets = [0, 4, 2, 5, 6, 2]
const emptyDraft: NonNullable<Project['draft']> = { mods: {}, parts: [], lines: [] }
const github = 'https://github.com/elreco/opencarmods'
function App() {
  const { fr, toggle } = useLang(),
    t = (en: string, frText: string) => (fr ? frText : en)
  const [p, setP] = useState<Project>(demo),
    [ready, loaded] = useState(false),
    [items, setItems] = useState<Project[]>([])
  const [saved, setSaved] = useState<Project | null>()
  const [details, setDetails] = useState(false)
  const [more, setMore] = useState(false)
  const [startSection, setStartSection] = useState<Section>('catalog')
  const [catalogFilter, setCatalogFilter] = useState(0)
  function browse(section: Section, group = 0) {
    setCatalogFilter(group)
    setStartSection(section)
    open('parts')
  }
  const [mode, tabMode] = useState<Mode>('looks')
  const [collection, inspect] = useState<Project>()
  const [viewMode, showViewMode] = useState<ViewMode>('grid')
  function openViews(mode: ViewMode = 'grid') {
    if (quick.loading || busy) return
    showViewMode(mode)
    open('views')
  }
  const [manual, transfer] = useState(false)
  const [dialog, open] = useState(''),
    [msg, show] = useState(''),
    timer = useRef<number>(0)
  function notify(text: string) {
    show(text)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => show(''), 4200)
  }
  const [cat, tab] = useState(0),
    [list, setList] = useState<Choice[]>([])
  const [paint, setPaint] = useState(false)
  const [loading, setLoading] = useState(false)
  const [returnDialog, resume] = useState('')
  const [automatic, setAutomatic] = useState(() => localStorage.getItem('autoPreview') !== 'off')
  const [provider, selectProvider] = useState<Provider>('openrouter'),
    [busy, wait] = useState(false),
    [prompt, setPrompt] = useState(''),
    [assistant, assist] = useState(false)
  const [format, setFormat] = useState('png'),
    [pair, setPair] = useState(false),
    [title, rename] = useState(''),
    [baseIndex, baseSelect] = useState(0)
  const [rate, setRate] = useState('')
  useEffect(() => {
    let active = true
    setRate('')
    if (provider === 'openrouter' && dialog === 'review' && keys.openrouter && !assistant)
      estimate(models.openrouter)
        .then((v) => {
          if (active) setRate(v)
        })
        .catch(() => {})
    return () => {
      active = false
    }
  }, [dialog, provider, assistant])
  const ctrl = useRef<AbortController | null>(null),
    parts = useRef<HTMLInputElement>(null),
    edited = useRef<HTMLInputElement>(null)
  const current = p.versions[p.index],
    src = current.image,
    base = p.versions[baseIndex]?.image || p.versions[0].image
  const draft = p.draft ?? emptyDraft
  const area = useProtection(
    src,
    draft,
    p.protectedIndex === p.index ? p.vehicle?.protectedAreas : undefined,
  )
  const { lines } = area
  const working = { ...draft, lines }
  const { parts: photos } = draft
  const mods = normalized(draft.mods),
    fields = controls(t)
  const refs = references(draft)
  const maxParts = draft.inspiration ? 2 : 3
  const inspTool = { name: 'Inspiration', heading: 'Inspiration', icon: Images }
  function styles(next: Mode) {
    if (quick.loading || busy) return
    tabMode(next)
    open('styling')
  }
  function applyBuild(value: Build) {
    quick.stop()
    setDetails(false)
    setPaint(false)
    setP({ ...p, draft: { ...value, lines: [] }, updated: Date.now() })
    switchTool(parentTool(+Object.keys(value.mods)[0] || 0))
    open('')
    show('')
  }
  function override(i: number) {
    const ref = draft.inspiration
    if (!ref || !ref.features.includes(i)) return {}
    const features = ref.features.filter((v) => v !== i)
    return { inspiration: features.length ? { ...ref, features } : undefined }
  }
  const all = categories(t),
    tool = all[cat]
  const { option, hex, amount, camber } = mods[cat] ?? {}
  const colorName = hex ? names[colors.indexOf(hex)] || hex : t('Original color', 'Couleur d’origine')
  const changes = selections(draft, t)
  const count = changes.length
  const summary =
    draft.style || (count === 1 ? changes[0].description : count + t(' changes', ' modifications'))
  const choice = list.find((m) => m.id === models.openrouter)
  const connected = !!keys[provider]
  const quick = useQuickPreview({
    project: p,
    provider,
    draft: working,
    enabled: !area.pending && ready && count > 0 && connected,
    paused: !!dialog || paint || busy || loading || details,
    list,
    t,
    notify,
  })
  const selectedRow = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = selectedRow.current
    if (row) row.scrollIntoView({ block: 'nearest' })
  }, [cat, mods, photos])
  function update(patch: Partial<typeof draft>) {
    const next = { ...draft, ...patch }
    if (!next.inspiration && !next.parts.length && !Object.keys(next.mods).length) {
      delete next.style
      delete next.unrestricted
      delete next.flipSide
      delete next.refinements
      setDetails(false)
    }
    setP({ ...p, draft: next })
  }
  function applyPart({ item, image }: Listing) {
    const others = photos.filter(
      (part) => part.product?.id !== item.id && (!item.target || part.target !== item.target),
    )
    if (others.length >= maxParts) {
      notify(
        t(
          'Remove a reference first. Three photos maximum.',
          'Retirez une pièce. Trois références maximum.',
        ),
      )
      return
    }
    const next = { ...mods }
    if (item.target === 1) delete next[2]
    for (const key in targetFor) if (targetFor[key] === item.target) delete next[+key]
    if (item.target === 13) {
      delete next[0]
      delete next[1]
    }
    if (item.target >= 2 && item.target <= 6 && bodyTargets[mods[3]?.option ?? 0] === item.target)
      delete next[3]
    update({
      parts: [...others, { image, target: item.target, product: item }],
      mods: next,
      ...override(
        item.target === 1 ? 2 : item.target === 13 ? 1 : item.target >= 2 && item.target <= 6 ? 3 : -1,
      ),
    })
    switchTool(7)
    open('')
    notify(
      t(
        'Added to your draft. Select AI preview to try it.',
        'Ajout au brouillon. Lancez Aperçu IA pour l’essayer.',
      ),
    )
  }
  function change(values: Settings) {
    const settings = { ...mods[cat], ...values }
    if (
      cat === 4 &&
      !settings.amount &&
      !settings.camber &&
      (settings.option === undefined || settings.option < 2)
    )
      return remove(cat)
    if (cat === 4 && settings.amount && settings.option === undefined) settings.option = 0
    if (cat === 2 && settings.option !== undefined) settings.amount ??= 20
    if (Object.entries(values).every(([key, v]) => mods[cat]?.[key as keyof Settings] === v)) return
    if (!Object.values(settings).some((value) => value !== undefined)) remove(cat)
    else {
      const target =
        cat === 2 ? 1 : cat === 1 || cat === 0 ? 13 : cat === 3 ? bodyTargets[settings.option ?? 0] : 0
      const keep = photos.filter((part) => !target || !part.product || part.target !== target)
      update({
        mods: { ...mods, [cat]: settings },
        ...override(cat),
        ...(keep.length !== photos.length && { parts: keep }),
      })
      if (keep.length !== photos.length)
        notify(
          t('New selection replaced the catalog part.', 'Ce réglage remplace la pièce du catalogue.'),
        )
    }
  }
  function setExtra(key: number, settings: Settings) {
    const keep = photos.filter((part) => part.target !== targetFor[key] || !part.product)
    update({ mods: { ...mods, [key]: settings }, ...(keep.length !== photos.length && { parts: keep }) })
  }
  function remove(i: number, group = false) {
    if (i === 8) update({ inspiration: undefined })
    else if (i === 7) update({ parts: [] })
    else {
      const next = { ...mods }
      delete next[i]
      if (group) for (const k in next) if (parentTool(+k) === i) delete next[+k]
      update({ mods: next })
    }
  }
  function switchTool(i: number) {
    setMore(false)
    tab(i)
  }
  function connect(fromReview = false) {
    resume(fromReview ? 'review' : dialog === 'quick' ? 'quick' : '')
    open('ai')
  }
  const error = () =>
    notify(
      t(
        'Could not read this file. Use a photo up to 25 MB or a valid project.',
        'Fichier illisible. Utilisez une photo de 25 Mo maximum ou un projet valide.',
      ),
    )
  const keep = async (proj: Project) => {
    try {
      await projects.put(proj)
      localStorage.setItem('current', proj.id)
      setSaved(proj)
    } catch {
      setSaved(null)
      notify(
        t(
          'Storage full or unavailable. Export your project.',
          'Stockage indisponible. Exportez votre projet.',
        ),
      )
    }
  }
  const [sceneId, setScene] = useState(1)
  const [deleting, targetVersion] = useState(0)
  function removeVersion() {
    if (!deleting || !p.versions[deleting]) return
    quick.stop()
    const remap = (i: number) => (i === deleting ? 0 : i > deleting ? i - 1 : i)
    const index = p.index === deleting ? deleting - 1 : remap(p.index)
    const reference = remap(baseIndex)
    baseSelect(reference === index ? 0 : reference)
    const versions = p.versions
      .filter((_, i) => i !== deleting)
      .map((v) => (v.sourceIndex === undefined ? v : { ...v, sourceIndex: remap(v.sourceIndex) }))
    setP({
      ...p,
      versions,
      configurations: p.configurations?.map((c) => ({ ...c, source: remap(c.source) })),
      protectedIndex:
        p.protectedIndex === undefined || p.protectedIndex === deleting
          ? undefined
          : remap(p.protectedIndex),
      index,
      updated: Date.now(),
      draft:
        p.index === deleting ? { ...draft, lines: [], unrestricted: false, flipSide: false } : p.draft,
    })
    setPaint(false)
    open('')
  }
  function versionActions(i: number) {
    return {
      t,
      id: i,
      locked: busy || quick.loading || loading,
      choose: () => choose(i),
      rebuild: p.versions[i].recipe
        ? () => {
            if (count && !confirm(t('Replace the current draft?', 'Remplacer le brouillon actuel ?')))
              return
            const { build, gap } = replay(p, i)
            go({ ...p, index: 0, draft: { ...build, lines: [] } })
            if (gap)
              notify(
                t(
                  'Only available settings were restored. Check your draft.',
                  'Seuls les réglages disponibles ont été repris. Vérifiez le brouillon.',
                ),
              )
          }
        : undefined,
      sheet: () => sheet(p, i, t).catch(() => notify(t('Export failed', 'Export impossible'))),
      scene: () => {
        if (p.versions.length >= 100) {
          notify(t('Project full', 'Projet plein'))
          return
        }
        quick.stop()
        choose(i)
        setPaint(false)
        setScene(1)
        open('scene')
      },
      download: async () => {
        try {
          save(await exported(p.versions[i].image, undefined, 'image/png'), 'opencarmods-' + i + '.png')
        } catch {
          notify(t('Export failed', 'Export impossible'))
        }
      },
      remove: () => {
        if (i) {
          targetVersion(i)
          open('deleteVersion')
        }
      },
    }
  }
  function go(project: Project, scene = 0, identify = false) {
    setDetails(false)
    switchTool(0)
    setPaint(false)
    baseSelect(0)
    setP(project)
    if (scene) setScene(scene)
    if (identify) browse('vehicle')
    else open(scene ? 'scene' : '')
  }
  function choose(index: number) {
    if (index === p.index) return
    setPaint(false)
    setP({ ...p, index, draft: { ...draft, lines: [], unrestricted: false, flipSide: false } })
    if (index === baseIndex) baseSelect(0)
  }
  function keepPreview() {
    quick.stop()
    if (quick.image)
      add(quick.image, t('Preview · ', 'Aperçu · ') + summary, brief(working), quick.timing)
  }
  function add(image: string, name: string, instruction?: string, timing?: Version['timing']) {
    if (p.versions.length >= 100) {
      notify(t('Project full. Start a new project.', 'Projet plein. Créez un projet.'))
      return
    }
    setDetails(false)
    setP({
      ...p,
      draft: instruction ? undefined : { ...draft, lines: [], unrestricted: false, flipSide: false },
      index: p.versions.length,
      versions: [
        ...p.versions,
        {
          image,
          name: name.slice(0, 120),
          products: instruction
            ? photos.flatMap((part) => (part.product ? [part.product] : []))
            : undefined,
          timing,
          recipe: instruction ? snapshot(draft) : undefined,
          prompt: instruction,
          sourceIndex: instruction ? p.index : undefined,
        },
      ],
      updated: Date.now(),
    })
    setPaint(false)
    if (dialog !== 'export') open('')
  }
  useEffect(() => {
    document.documentElement.lang = fr ? 'fr' : 'en'
  }, [fr])
  useEffect(() => {
    const access = restoreAccess()
      .then(async (last) => {
        try {
          if (await callback()) {
            selectProvider('openrouter')
            notify('OpenRouter ✓')
          } else selectProvider(last)
        } catch {
          notify(t('Connection unavailable', 'Connexion indisponible'))
        }
        if (keys.openrouter)
          catalog()
            .then(setList)
            .catch(() => {})
      })
      .catch(() => notify(t('Local connections unavailable', 'Connexions locales indisponibles')))
    const project = projects
      .get(localStorage.getItem('current') || 'demo')
      .then((v) => {
        if (v) {
          setP(v)
          try {
            const lastScene = JSON.parse(sessionStorage.getItem('sceneEdit') || 'null')
            if (
              lastScene?.project === v.id + ':' + (v.activeView ?? 0) + ':' + v.index &&
              [1, 2, 3, 4].includes(lastScene.id)
            ) {
              setScene(lastScene.id)
              open('scene')
            }
          } catch {
            /* Skip corrupt drafts. */
          }
        }
      })
      .catch(() => notify('IndexedDB unavailable'))
    void Promise.all([project, access]).finally(() => loaded(true))
  }, [])
  useEffect(() => {
    if (ready && dialog !== 'scene' && !(dialog === 'ai' && returnDialog === 'scene')) {
      try {
        sessionStorage.removeItem('sceneEdit')
      } catch {
        /* No session storage. */
      }
    }
  }, [ready, dialog, returnDialog])
  useEffect(() => {
    if (!ready) return
    // Slider and keyboard updates should not rewrite a large project on each event.
    if (
      !p.draft ||
      (!p.draft.lines.length && !Object.keys(p.draft.mods).length && !p.draft.parts.length)
    ) {
      void keep(p)
      return
    }
    let queued = true
    const flush = () => {
      if (queued) {
        queued = false
        void keep(p)
      }
    }
    const timer = window.setTimeout(flush, 120)
    const visibility = () => {
      if (document.hidden) flush()
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', flush)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', flush)
    }
  }, [p, ready])
  const garageRequest = useRef(0)
  useEffect(() => {
    if (dialog !== 'garage') return
    void refresh()
    return () => {
      garageRequest.current++
      inspect(undefined)
      setItems([])
    }
  }, [dialog])
  async function refresh() {
    const request = ++garageRequest.current
    const stored = await projects
      .orderBy('updated')
      .reverse()
      .toArray()
      .catch(() => {
        if (request === garageRequest.current)
          notify(t('Could not load saved cars.', 'Impossible de charger les voitures enregistrées.'))
        return []
      })
    if (request !== garageRequest.current) return
    setItems([p, ...stored.filter((x) => x.id !== p.id)].sort((a, b) => +b.favorite - +a.favorite))
  }
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (
        dialog ||
        busy ||
        loading ||
        paint ||
        ['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)
      )
        return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        choose(Math.max(0, Math.min(p.versions.length - 1, p.index + (e.shiftKey ? 1 : -1))))
      }
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })
  const source = usePhotoImport(t, dialog, open, go, ready && !busy && !loading)
  function duplicate(v: Project) {
    go({ ...v, id: uid(), title: v.title.slice(0, 110) + t(' copy', ' copie'), updated: Date.now() })
  }
  async function download(share = false) {
    try {
      const blob = await exported(src, pair ? base : undefined, 'image/' + format)
      const name = 'opencarmods-' + Date.now() + '.' + format
      const file = new File([blob], name, { type: blob.type })
      if (share && navigator.canShare?.({ files: [file] }))
        await navigator.share({ files: [file], title: p.title })
      else save(blob, name)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') notify(t('Export failed', 'Export impossible'))
    }
  }
  function adjustProtection() {
    quick.stop()
    if (area.pending) update({ unrestricted: true })
    if (dialog) open('')
    setPaint(true)
  }
  function protection(review: boolean) {
    return (
      <Protection
        src={src}
        area={area}
        t={t}
        review={review}
        edit={adjustProtection}
        flip={() => {
          quick.stop()
          if (dialog === 'review') setPrompt(brief({ ...working, lines: area.flipped() }))
          update({ flipSide: !draft.flipSide })
        }}
        reset={() => {
          quick.stop()
          open('')
          update({ lines: [], unrestricted: false, flipSide: false })
        }}
        disable={() => {
          quick.stop()
          if (dialog === 'review') setPrompt(brief(draft.lines.length ? { ...draft, lines: [] } : draft))
          update({ lines: [], unrestricted: true, flipSide: false })
        }}
      />
    )
  }
  function review(preview = false, chat = false) {
    transfer(chat)
    if (area.pending) {
      notify(t('Finding the car on this device…', 'Repérage de la voiture en cours…'))
      return
    }
    if (!count || loading || !ready || busy || quick.loading) return
    if (p.versions.length >= 100) {
      notify(t('Project full. Start a new project.', 'Projet plein. Créez un projet.'))
      return
    }
    if (lines.length && !hasSelection(lines)) {
      setPaint(true)
      notify(
        t(
          'Empty selection. Brush an area or clear the selection.',
          'Zone vide. Peignez une zone ou effacez la sélection.',
        ),
      )
      return
    }
    if (preview) {
      open('quick')
      return
    }
    assist(false)
    setPrompt(brief(working))
    open('review')
  }
  async function run() {
    if (!count || ctrl.current || loading) return
    quick.stop()
    const id = assistant ? 'claude' : provider
    if (!hasKey(id)) {
      connect(true)
      return
    }
    const abort = new AbortController()
    ctrl.current = abort
    show('')
    wait(true)
    try {
      const result = await generate(
        id,
        [src, ...refs],
        prompt,
        AbortSignal.any([abort.signal, AbortSignal.timeout(310000)]),
        choice,
      )
      if (abort.signal.aborted) return
      if (assistant) {
        if (typeof result.prompt !== 'string' || !result.prompt.trim() || result.prompt.length > 5000)
          throw Error()
        setPrompt(result.prompt)
        assist(false)
        return
      }
      const image = await composite(src, result.image, lines)
      if (!abort.signal.aborted) add(image, summary, prompt, result.timing)
    } catch (e) {
      const reason = (e as Error).message
      if (!abort.signal.aborted)
        notify(
          (
            {
              '401': t('Invalid key', 'Clé invalide'),
              '403': t('Access denied', 'Accès refusé'),
              '402': t('Insufficient credits', 'Crédits insuffisants'),
              '429': t('Rate limit reached', 'Limite atteinte'),
              '413': t('Files too large', 'Fichiers trop grands'),
            } as Record<string, string>
          )[reason] ||
            t(
              'No result. Check provider access, image support and connection.',
              'Aucun résultat. Vérifiez la connexion, les accès et le modèle.',
            ),
        )
    } finally {
      ctrl.current = null
      wait(false)
    }
  }
  const headings: Record<string, string> = {
    views: t('My views', 'Mes vues'),
    styling: t('Style studio', 'Studio de styles'),
    scene: t('Change background', 'Changer le décor'),
    deleteVersion: t('Delete version?', 'Supprimer la version ?'),
    importPhoto: source.picked
      ? t('Your new project', 'Votre nouveau projet')
      : t('Add your car', 'Ajouter votre voiture'),
    parts: t('Parts & budget', 'Pièces et budget'),
    quick: t('AI preview', 'Aperçu IA'),
    ai: t('AI connections', 'Connexions IA'),
    garage: t('My garage', 'Mon garage'),
    export: t('Export & share', 'Exporter et partager'),
    review: busy
      ? assistant
        ? t('Photo analysis', 'Analyse de la photo')
        : t('AI render', 'Rendu IA')
      : assistant
        ? t('Review with Claude', 'Analyser avec Claude')
        : t('Review changes', 'Vérifier les choix'),
    name: t('Project settings', 'Réglages du projet'),
    compare: t('Compare versions', 'Comparer les versions'),
    help: t('Welcome to OpenCarMods', 'Bienvenue sur OpenCarMods'),
  }
  const AI = keys[provider] ? providers[provider] : t('Connect AI', 'Connecter une IA')

  const picker = (i: number) =>
    change({ option: i, ...(cat === 4 && amount === undefined ? { amount: 30 } : {}) })
  const swatch = (v: string) => {
    if (/^#[0-9a-f]{6}$/i.test(v)) change({ hex: v.toUpperCase() })
  }
  return (
    <div>
      {source.dragging && (
        <div className="dragTarget">
          <span>
            <ImagePlus />
            {t('Drop to preview', 'Déposez pour prévisualiser')}
          </span>
        </div>
      )}
      <input
        hidden
        ref={source.file}
        type="file"
        multiple
        accept={photoAccept + ',.opencarmods'}
        onChange={source.choose}
      />
      <input
        hidden
        ref={parts}
        type="file"
        multiple
        accept="image/*"
        onChange={async (e) => {
          const files = Array.from(e.target.files || []).slice(0, maxParts - photos.length)
          e.target.value = ''
          if (!files.length || loading) return
          setLoading(true)
          try {
            const added = await Promise.all(
              files.map(async (f) => ({ image: await readPhoto(f, 1024), target: 0 })),
            )
            update({ parts: [...photos, ...added] })
          } catch {
            error()
          } finally {
            setLoading(false)
          }
        }}
      />
      <input
        hidden
        ref={edited}
        type="file"
        accept="image/*"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f && !loading) {
            setLoading(true)
            try {
              add(await composite(src, await readPhoto(f), lines), summary, prompt)
            } catch {
              error()
            } finally {
              setLoading(false)
            }
          }
        }}
      />
      <header inert={!ready || loading}>
        <div className="top">
          <button className="brand" onClick={() => open('help')}>
            <img src="/mark.svg" alt="" />
            <span>
              OpenCar<b>Mods</b>
            </span>
          </button>
          <span className="studioLabel" aria-current="page">
            Studio
          </span>
          <nav className="row studioActions" aria-label={t('Studio tools', 'Outils du studio')}>
            <button
              className="openStyles"
              aria-haspopup="dialog"
              disabled={quick.loading}
              onClick={() => styles('looks')}
            >
              <PanelsTopLeft />
              Styles
            </button>
            <button
              className="inspoDirect"
              aria-haspopup="dialog"
              disabled={quick.loading}
              onClick={() => styles('inspiration')}
            >
              <Images />
              Inspiration
            </button>
            <button aria-haspopup="dialog" onClick={() => open('garage')}>
              <Warehouse />
              Garage
            </button>
          </nav>
          <div className="row controls">
            <a title="GitHub" className="git" href={github} target="_blank" rel="noreferrer">
              <svg viewBox="0 0 24 24" fill="currentColor" stroke="none">
                <path d="M12 .7A11.5 11.5 0 0 0 8.36 23.1c.58.1.79-.25.79-.55v-2.14c-3.23.7-3.91-1.36-3.91-1.36-.53-1.34-1.29-1.69-1.29-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.04 1.77 2.71 1.26 3.38.96.1-.75.4-1.26.74-1.55-2.58-.3-5.3-1.29-5.3-5.75 0-1.27.46-2.31 1.2-3.13-.12-.29-.52-1.47.12-3.08 0 0 .98-.31 3.2 1.2a11 11 0 0 1 5.84 0c2.22-1.51 3.19-1.2 3.19-1.2.65 1.61.25 2.79.12 3.08.75.82 1.2 1.86 1.2 3.13 0 4.47-2.72 5.45-5.31 5.74.42.36.79 1.07.79 2.16v3.14c0 .31.2.66.8.55A11.5 11.5 0 0 0 12 .7Z" />
              </svg>
            </a>
            <button className="lang plain" title="English / Français" onClick={toggle}>
              <Globe />
              {fr ? 'FR' : 'EN'}
            </button>
            <i className="divider" />
            <div className="bar row">
              <button className="upload" title={t('Upload photo', 'Importer')} onClick={source.show}>
                <ImagePlus className="desktopGlyph" />
                <Camera className="mobileGlyph" />
                <span>{t('Upload photo', 'Importer')}</span>
              </button>
              <button
                className="save"
                aria-busy={saved !== null && saved !== p}
                title={t('Save', 'Enregistrer')}
                onClick={() => {
                  keep(p).then(() => open('garage'))
                }}
              >
                {saved === null || saved === p ? <Save /> : <LoaderCircle className="saving" />}
                <span>{t('Save', 'Enregistrer')}</span>
              </button>
              <button
                className="primary export"
                title={t('Export', 'Exporter')}
                onClick={() => open('export')}
              >
                <Download />
                <span>{t('Export', 'Exporter')}</span>
              </button>
            </div>
          </div>
        </div>
      </header>
      <main aria-busy={!ready || loading} inert={!ready || loading}>
        <div className="work">
          <aside>
            {all.map(({ name, icon: Icon }, i) => (
              <button
                key={i}
                className={cat === i ? 'sel' : ''}
                aria-pressed={cat === i}
                onClick={() => switchTool(i)}
              >
                <Icon />
                {changes.some((item) => parentTool(item.index) === i) && <i className="picked" />}
                <span>{name}</span>
              </button>
            ))}
            <button
              className="helpButton"
              title={t('How it works', 'Guide')}
              onClick={() => open('help')}
            >
              <CircleHelp />
              <span>{t('Help', 'Aide')}</span>
            </button>
          </aside>
          <section className="center">
            <Canvas
              key={p.id + ':' + (p.activeView ?? 0)}
              viewControl={
                <ViewControl
                  p={p}
                  t={t}
                  open={() => openViews()}
                  move={(idx) => go(withViews(p, viewsOf(p), idx))}
                />
              }
              quick={quick}
              openQuick={() => review(true)}
              saveQuick={keepPreview}
              rendered={!!current.prompt}
              original={p.versions[current.sourceIndex ?? 0]?.image || src}
              review={review}
              titleButton={
                <button
                  className="title plain"
                  onClick={() => {
                    rename(p.title)
                    open('name')
                  }}
                >
                  <span>{p.title}</span>
                  <ChevronDown />
                </button>
              }
              historyControls={
                <div className="glass tools row undo">
                  <button
                    className="plain square"
                    title={t('Undo', 'Annuler')}
                    disabled={!p.index}
                    onClick={() => choose(p.index - 1)}
                  >
                    <Undo2 />
                  </button>
                  <button
                    className="plain square"
                    title={t('Redo', 'Rétablir')}
                    disabled={p.index + 1 >= p.versions.length}
                    onClick={() => choose(p.index + 1)}
                  >
                    <Redo2 />
                  </button>
                </div>
              }
              t={t}
              src={src}
              base={base}
              pending={count}
              demo={src.startsWith('/')}
              areaControl={area.available || area.manual ? protection(false) : null}
              findingArea={area.pending}
              automaticZone={area.automatic}
              lines={lines}
              setLines={(lines) => update({ lines, unrestricted: !lines.length })}
              paint={paint}
              setPaint={(v) => (v ? adjustProtection() : setPaint(false))}
              hide={async () => {
                if (hasSelection(lines)) add(await redact(src, lines), t('Redacted', 'Masqué'))
                else notify(t('Brush an area first.', 'Peignez d’abord une zone.'))
              }}
            />
            <div className="history">
              <div className="row historyHead">
                <h3>Versions</h3>
                <span>{String(p.versions.length).padStart(2, '0')}</span>
                <div className="grow" />
                <button
                  className="plain listLink"
                  title={t('Parts & budget', 'Pièces et budget')}
                  onClick={() => browse(p.shopping?.length ? 'list' : 'catalog')}
                >
                  <ShoppingBag />
                  {t('Parts & budget', 'Pièces et budget')}
                  {!!p.shopping?.length && <i>{p.shopping.length}</i>}
                </button>
                <button
                  className="plain"
                  aria-label={t('Compare versions', 'Comparer les versions')}
                  disabled={p.versions.length < 2}
                  onClick={() => open('compare')}
                >
                  <Columns2 />
                  {t('Compare versions', 'Comparer les versions')}
                </button>
                <VersionMenu {...versionActions(p.index)} />
                {p.index > 0 && (
                  <button
                    className="plain trashVersion"
                    disabled={quick.loading}
                    title={t('Delete version', 'Supprimer la version')}
                    aria-label={t('Delete version', 'Supprimer la version')}
                    onClick={versionActions(p.index).remove}
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
              <div
                className="strip"
                ref={(element) => {
                  if (element) {
                    const target = element.children[p.index] as HTMLElement
                    if (target)
                      element.scrollLeft = Math.max(
                        0,
                        target.offsetLeft - element.offsetLeft - target.offsetWidth,
                      )
                  }
                }}
              >
                {p.versions.map((v, i) => (
                  <VersionMenu key={i} {...versionActions(i)}>
                    <button
                      aria-pressed={p.index === i}
                      title={v.prompt || v.name}
                      className={p.index === i ? 'chosen' : ''}
                      onClick={() => choose(i)}
                    >
                      <img src={v.image} alt="" />
                      {p.index === i && (
                        <i>
                          <Check />
                        </i>
                      )}
                      <span>{!i ? t('Original', 'Original') : v.name}</span>
                    </button>
                  </VersionMenu>
                ))}
                <button
                  className="add"
                  disabled={!count || loading || quick.loading || area.pending}
                  title={t('New version', 'Nouvelle version')}
                  onClick={() => review()}
                >
                  <Plus />
                </button>
              </div>
            </div>
          </section>
          <section className="inspector">
            <div className="row heading">
              <h2>{tool.heading}</h2>
              <button
                className="plain"
                title={t('Reset settings', 'Réinitialiser')}
                disabled={!changes.some((x) => parentTool(x.index) === cat)}
                onClick={() => remove(cat, true)}
              >
                <RotateCcw />
                {t('Reset', 'Réinitialiser')}
              </button>
            </div>
            <motion.div
              key={cat}
              className="form"
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18 }}
            >
              {[1, 2, 3, 7].includes(cat) && (
                <div className="browseRow">
                  <button
                    className="grow"
                    onClick={() => browse('catalog', cat === 1 ? 13 : cat === 2 ? 1 : cat === 3 ? 2 : 0)}
                  >
                    <BookOpen />
                    {t('Browse catalog', 'Catalogue')}
                    <ChevronRight />
                  </button>
                  <button title={t('Import link', 'Importer le lien')} onClick={() => browse('import')}>
                    <Link2 />
                    {cat === 7 ? t('Import', 'Importer') : null}
                  </button>
                </div>
              )}
              {cat !== 0 && cat !== 6 && tool.options.length > 0 && (
                <div className="options">
                  {tool.options.map((o, i) => (
                    <button
                      key={i}
                      aria-pressed={i === option}
                      onClick={() => picker(i)}
                      className={i === option ? 'sel' : ''}
                    >
                      <span className={'sample sample' + cat + ' v' + i}>
                        {cat === 2 ? <Wheel index={i} /> : <tool.icon />}
                      </span>
                      {o}
                    </button>
                  ))}
                </div>
              )}
              {([0, 1, 2].includes(cat) || (cat === 5 && option !== undefined)) && (
                <div>
                  <div className="row field">
                    <b>{t('Color palette', 'Nuancier')}</b>
                    {hex && (
                      <button className="plain" onClick={() => change({ hex: undefined })}>
                        {t('Original color', 'Couleur d’origine')}
                      </button>
                    )}
                  </div>
                  <div className="swatches">
                    {colors.map((c, i) => (
                      <button
                        key={c}
                        title={names[i]}
                        aria-label={names[i]}
                        aria-pressed={hex === c}
                        onClick={() => swatch(c)}
                        style={{ backgroundColor: c }}
                        className={hex === c ? 'chosen' : ''}
                      >
                        {hex === c && <Check />}
                      </button>
                    ))}
                  </div>
                  <div className="colorInput row">
                    <label
                      title={t('Custom color', 'Couleur personnalisée')}
                      style={{
                        backgroundColor: hex || 'transparent',
                        border: hex ? undefined : '1px dashed #83868f',
                      }}
                    >
                      <input
                        type="color"
                        aria-label="Color"
                        value={hex || '#ffffff'}
                        onChange={(e) => swatch(e.target.value)}
                      />
                    </label>
                    <span>{colorName}</span>
                    <input
                      key={hex || 'default'}
                      aria-label="HEX"
                      maxLength={7}
                      defaultValue={hex || ''}
                      placeholder="#HEX"
                      onBlur={(e) => {
                        let v = e.target.value.replace('#', '')
                        if (/^[a-f0-9]{6}$/i.test(v)) swatch('#' + v)
                        else e.target.value = hex || ''
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') e.currentTarget.blur()
                      }}
                    />
                    <button
                      className="plain square"
                      title={t('Pick color', 'Pipette')}
                      onClick={async (e) => {
                        const eye = (window as any).EyeDropper
                        if (eye) {
                          try {
                            swatch((await new eye().open()).sRGBHex)
                          } catch {}
                        } else e.currentTarget.parentElement?.querySelector('input')?.click()
                      }}
                    >
                      <Pipette />
                    </button>
                  </div>
                </div>
              )}
              {cat === 0 && (
                <div>
                  <div className="row field">
                    <b>{t('Finish', 'Finition')}</b>
                    <button className="plain more" onClick={() => setMore(!more)} aria-expanded={more}>
                      {more ? t('Less', 'Moins') : t('More', 'Plus')} <ChevronRight />
                    </button>
                  </div>
                  <div className="finishes">
                    {tool.options.map(
                      (o, i) =>
                        (more || i < 4 || i === option) && (
                          <button
                            key={o}
                            aria-pressed={i === option}
                            className={i === option ? 'sel' : ''}
                            onClick={() => picker(i)}
                          >
                            <i className={'ball b' + i} />
                            {o}
                          </button>
                        ),
                    )}
                  </div>
                </div>
              )}
              {[2, 4].includes(cat) && (
                <label>
                  {cat === 2 ? t('Rim diameter', 'Diamètre') : t('Ride height change', 'Hauteur')} ·{' '}
                  {amount ?? (cat === 2 ? 20 : 30)}
                  {cat === 2 ? '″' : ' mm'}
                  <input
                    type="range"
                    min={cat === 2 ? 14 : 0}
                    max={cat === 2 ? 24 : 130}
                    value={amount ?? (cat === 2 ? 20 : 30)}
                    onChange={(e) => change({ amount: +e.target.value })}
                  />
                </label>
              )}
              {[2, 3, 6].includes(cat) && (
                <div className="extraFields">
                  {fields.map((field, k) => {
                    if (k < 9 || parentTool(k) !== cat) return null
                    const value = mods[k]
                    return (
                      <div key={k} className="extraField">
                        <b>{field.name}</b>
                        <ChoiceField
                          aria-label={field.name}
                          value={value?.option ?? ''}
                          onValueChange={(n) =>
                            n === ''
                              ? remove(k)
                              : setExtra(k, {
                                  ...(k === 11 && +n !== 2 && !value?.hex ? { hex: '#202020' } : {}),
                                  ...value,
                                  option: +n,
                                })
                          }
                        >
                          <option value="">{t('Original', 'Origine')}</option>
                          {field.options.map((name, i) => (
                            <option key={i} value={i}>
                              {name}
                            </option>
                          ))}
                        </ChoiceField>
                        {cat === 6 && (
                          <label
                            className="extraColor"
                            title={value?.hex ?? t('Custom color', 'Couleur personnalisée')}
                            style={{ backgroundColor: value?.hex }}
                          >
                            {!value?.hex && <Pipette />}
                            <input
                              type="color"
                              aria-label={field.name + t(' color', ' · couleur')}
                              value={value?.hex ?? '#202020'}
                              onChange={(e) =>
                                setExtra(k, {
                                  option: value?.option ?? 0,
                                  hex: e.target.value.toUpperCase(),
                                })
                              }
                            />
                          </label>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
              {cat === 4 && (
                <label>
                  {t('Camber', 'Carrossage')} · {camber ?? 0}°
                  <input
                    type="range"
                    min="-15"
                    max="5"
                    value={camber ?? 0}
                    onChange={(e) => change({ camber: +e.target.value })}
                  />
                </label>
              )}
              {cat === 7 && (
                <div className="partsList">
                  <p>
                    {t(
                      'Try up to three products or photos together. Choose a location for each photo.',
                      'Essayez jusqu’à trois produits ou photos ensemble. Précisez l’emplacement de chaque photo.',
                    )}
                  </p>
                  {photos.map((part, i) => (
                    <div key={i} className="row gap-2">
                      {part.image ? (
                        <img src={part.image} alt="" />
                      ) : part.product?.color ? (
                        <i className="refColor" style={{ background: part.product.color }} />
                      ) : (
                        <Box />
                      )}
                      {part.product ? (
                        <div className="refLabel">
                          <b>{partName(part, t)}</b>
                          <small>
                            {[part.product.finish, part.product.diameter && part.product.diameter + '″']
                              .filter(Boolean)
                              .join(' · ')}
                          </small>
                        </div>
                      ) : (
                        <ChoiceField
                          aria-label={t('Location', 'Emplacement') + ' ' + (i + 1)}
                          value={part.target}
                          onValueChange={(choice) =>
                            update({
                              parts: photos.map((x, j) =>
                                i === j ? { ...x, target: Number(choice) } : x,
                              ),
                            })
                          }
                        >
                          {targets(t).map((target, index) => (
                            <option key={index} value={index}>
                              {target}
                            </option>
                          ))}
                        </ChoiceField>
                      )}
                      <button
                        className="plain square"
                        title={t('Remove photo', 'Retirer la photo')}
                        onClick={() => update({ parts: photos.filter((_, j) => i !== j) })}
                      >
                        <X />
                      </button>
                    </div>
                  ))}
                  <button
                    className="wide"
                    disabled={loading || photos.length >= maxParts}
                    onClick={() => parts.current?.click()}
                  >
                    <ImagePlus />
                    {t('Add photos', 'Ajouter des photos')}
                  </button>
                </div>
              )}
            </motion.div>
            <section className="build" aria-label={t('Selected changes', 'Modifications choisies')}>
              {count > 0 && (
                <div className="refinements">
                  <button className="plain" aria-expanded={details} onClick={() => setDetails(!details)}>
                    <PencilLine />
                    {draft.refinements?.trim()
                      ? t('Edit details', 'Modifier les précisions')
                      : t('Add details', 'Ajouter des précisions')}
                    <ChevronDown />
                  </button>
                  {details && !dialog && (
                    <div>
                      <textarea
                        autoFocus
                        aria-label={t('Optional details', 'Précisions facultatives')}
                        maxLength={360}
                        rows={2}
                        placeholder={t(
                          'e.g. Keep the roof and mirrors black',
                          'Ex. Garder le toit et les rétroviseurs noirs',
                        )}
                        value={draft.refinements ?? ''}
                        onChange={(e) => update({ refinements: e.target.value })}
                      />
                      <div className="row">
                        <span>
                          {draft.refinements?.length ?? 0}/360 ·{' '}
                          {t('Included in AI edits', 'Transmis à l’IA')}
                        </span>
                        <button className="plain" onClick={() => setDetails(false)}>
                          <Check />
                          {t('Done', 'Terminer')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
              <div className="row buildHead">
                <ListChecks />
                <b>{draft.style || t('Your build', 'Modifications')}</b>
                <span>{count}</span>
                {count > 0 && (
                  <button
                    className="plain moreIdeas"
                    onClick={() => styles('explore')}
                    disabled={quick.loading}
                  >
                    {t('Explore', 'Explorer')}
                  </button>
                )}
                {count > 0 && (
                  <button
                    className="plain"
                    onClick={() => {
                      quick.stop()
                      setDetails(false)
                      setP({ ...p, draft: undefined })
                    }}
                  >
                    {t('Clear all', 'Tout effacer')}
                  </button>
                )}
              </div>
              <div aria-live="polite" aria-atomic="true" className="chips">
                {!count && (
                  <p>
                    {t(
                      'Select changes, then preview or render them together.',
                      'Choisissez des modifications, puis lancez un aperçu ou un rendu.',
                    )}
                  </p>
                )}
                {changes.map(({ index, hex, description }) => {
                  const section = index === 8 ? inspTool : fields[index]
                  return (
                    <div
                      key={index}
                      ref={parentTool(index) === cat ? selectedRow : undefined}
                      className="chip"
                    >
                      <button
                        className="plain"
                        onClick={() =>
                          index === 8 ? styles('inspiration') : switchTool(parentTool(index))
                        }
                        title={section.heading + ' · ' + description}
                      >
                        {hex ? <i style={{ background: hex }} /> : <section.icon />}
                        <span>{section.name}</span>
                        <b>{description}</b>
                      </button>
                      <button
                        className="plain square"
                        title={t('Remove ', 'Retirer ') + section.name}
                        onClick={() => remove(index)}
                      >
                        <X />
                      </button>
                    </div>
                  )
                })}
              </div>
              {count > 0 && (
                <p className="statusLine" role="status">
                  {quick.auto
                    ? t(
                        'Auto preview on · Each update can cost credits.',
                        'Aperçu auto · Chaque essai peut coûter des crédits.',
                      )
                    : quick.image
                      ? t(
                          'Keep the preview as your base before editing another part.',
                          'Figez cet aperçu avant de modifier une autre pièce.',
                        )
                      : connected
                        ? t(
                            'All changes will render together after confirmation.',
                            'Un seul rendu après confirmation.',
                          )
                        : t(
                            'Connect AI to preview or render.',
                            'Connectez une IA pour l’aperçu ou le rendu.',
                          )}
                </p>
              )}
            </section>
            <div className="generate">
              <button
                className="primary wide"
                disabled={!count || !ready || loading || quick.loading || area.pending}
                onClick={() => review()}
              >
                <Aperture />
                {area.pending
                  ? t('Finding the car…', 'Repérage de la voiture…')
                  : t('Review changes', 'Vérifier les choix')}
              </button>
              <button className="plain wide provider connect" title={AI} onClick={() => connect()}>
                {keys[provider] ? (
                  <>
                    <i />
                    <span>{modelName(provider, list)}</span>
                  </>
                ) : (
                  <>
                    <Plug />
                    {AI}
                  </>
                )}
                <ChevronDown />
              </button>
            </div>
          </section>
        </div>
      </main>

      <Dialog.Root
        open={!!dialog}
        onOpenChange={(v) => {
          if (!v && !busy && !loading) open(dialog === 'ai' ? returnDialog : '')
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="shade" />
          <Dialog.Content
            onEscapeKeyDown={(e) => {
              if (document.querySelector('[role=listbox],[role=menu]')) e.preventDefault()
            }}
            aria-describedby={undefined}
            className={'modal ' + dialog}
          >
            <div className="heading row">
              <Dialog.Title>{headings[dialog]}</Dialog.Title>
              <Dialog.Close className="plain square" title={t('Close', 'Fermer')} disabled={busy}>
                <X />
              </Dialog.Close>
            </div>
            {(dialog === 'views' || (dialog === 'ai' && returnDialog === 'views')) && (
              <div hidden={dialog !== 'views'}>
                <ViewStudio
                  {...{ p, t, provider, busy, wait, go }}
                  model={choice}
                  start={viewMode}
                  update={(v) => {
                    setP(v)
                    baseSelect(0)
                    setPaint(false)
                  }}
                  connect={() => {
                    resume('views')
                    open('ai')
                  }}
                />
              </div>
            )}
            {(dialog === 'styling' || (dialog === 'ai' && returnDialog === 'styling')) && (
              <div hidden={dialog !== 'styling'}>
                <StyleLab
                  mode={mode}
                  tab={tabMode}
                  t={t}
                  p={p}
                  draft={draft}
                  provider={provider}
                  model={choice}
                  apply={applyBuild}
                  wait={wait}
                  busy={busy}
                  commit={(v) =>
                    setP((prev) => ({ ...prev, versions: [...prev.versions, v], updated: Date.now() }))
                  }
                  choose={(v) => {
                    go({ ...p, index: p.versions.indexOf(v), draft: undefined })
                    baseSelect(p.index)
                  }}
                  connect={() => {
                    resume('styling')
                    open('ai')
                  }}
                />
              </div>
            )}
            {dialog === 'deleteVersion' && p.versions[deleting] && (
              <>
                <img className="banner" alt="" src={p.versions[deleting].image} />
                <strong>{p.versions[deleting].name}</strong>
                <p>
                  {t(
                    'This permanently deletes this version. The original and other versions are kept.',
                    'Cette version sera supprimée définitivement. L’original et les autres versions seront conservés.',
                  )}
                </p>
                <div className="row gap-2">
                  <button onClick={() => open('')}>{t('Cancel', 'Annuler')}</button>
                  <button className="primary grow" onClick={removeVersion}>
                    <Trash2 />
                    {t('Delete version', 'Supprimer la version')}
                  </button>
                </div>
              </>
            )}
            {(dialog === 'scene' || (dialog === 'ai' && returnDialog === 'scene')) && (
              <div hidden={dialog !== 'scene'}>
                <Scene
                  t={t}
                  src={src}
                  project={p.id + ':' + (p.activeView ?? 0) + ':' + p.index}
                  id={sceneId}
                  setId={setScene}
                  provider={provider}
                  model={choice}
                  connect={() => {
                    resume('scene')
                    open('ai')
                  }}
                  busy={busy}
                  wait={wait}
                  save={(image, name, prompt, timing) => {
                    setP({
                      ...p,
                      index: p.versions.length,
                      versions: [...p.versions, { image, name, prompt, timing, sourceIndex: p.index }],
                      updated: Date.now(),
                      draft: p.draft
                        ? { ...draft, lines: [], unrestricted: false, flipSide: false }
                        : undefined,
                    })
                    baseSelect(p.index)
                    open('')
                  }}
                />
              </div>
            )}
            {dialog === 'importPhoto' && <PhotoImport t={t} source={source} />}
            {dialog === 'parts' && (
              <PartsStudio
                t={t}
                p={p}
                provider={provider}
                initial={startSection}
                category={catalogFilter}
                change={(patch) => setP({ ...p, ...patch, updated: Date.now() })}
                apply={applyPart}
                notify={notify}
                connect={() => {
                  setStartSection('vehicle')
                  resume('parts')
                  open('ai')
                }}
              />
            )}
            {dialog === 'ai' && (
              <Connections
                manual={
                  count && !area.pending && !quick.loading && ['', 'review'].includes(returnDialog)
                    ? () => {
                        if (returnDialog === 'review') {
                          transfer(true)
                          open('review')
                        } else review(false, true)
                      }
                    : undefined
                }
                {...{
                  t,
                  active: assistant && returnDialog === 'review' ? 'claude' : provider,
                  setActive: selectProvider,
                  saving: saved !== null && saved !== p,
                  close: () => open(returnDialog),
                  notify,
                  list,
                  setList,
                }}
              />
            )}
            {dialog === 'name' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (title.trim()) {
                    setP({ ...p, title: title.trim() })
                    open('')
                  }
                }}
              >
                <label>
                  {t('Name', 'Nom')}
                  <input maxLength={100} value={title} onChange={(e) => rename(e.target.value)} />
                </label>
                <button type="button" onClick={() => browse('vehicle')}>
                  <Box />
                  {t('Vehicle profile', 'Profil véhicule')}
                </button>
                <button type="button" onClick={() => duplicate(p)}>
                  <Copy />
                  {t('Duplicate project', 'Dupliquer le projet')}
                </button>
                <button className="primary">{t('Save', 'Enregistrer')}</button>
              </form>
            )}
            {dialog === 'help' && (
              <>
                <img className="banner" src="/gt3.webp" />
                <h2>
                  {t(
                    'Preview car mods on your own photo with AI',
                    'Visualisez les modifications sur votre voiture avec l’IA',
                  )}
                </h2>
                <p>
                  {t(
                    'Select changes across categories. Your build updates immediately. Review and confirm once to generate the whole image. The shield in Edit area hides a plate before sending.',
                    'Choisissez des modifications dans plusieurs catégories. Le récapitulatif se met à jour immédiatement. Vérifiez et confirmez pour générer un seul rendu. Le bouclier dans Zone à modifier permet de cacher une plaque avant l’envoi.',
                  )}
                </p>
                <p>
                  {t(
                    'AI preview creates a lighter draft. Auto preview sends a new request after you pause. Each image may cost credits. Keep a preview to save it without another generation.',
                    'Aperçu IA crée une image légère. En mode auto, une pause dans vos réglages déclenche un nouvel envoi. Chaque image peut coûter des crédits. Conservez un aperçu pour l’enregistrer sans nouvelle génération.',
                  )}
                </p>
                <p>
                  {t(
                    'Generate with your provider, compare versions and export. Projects stay in this browser. Download a project file to keep a backup. AI previews cannot confirm real part fitment.',
                    'Générez avec votre fournisseur, comparez et exportez. Les projets restent dans ce navigateur. Téléchargez une sauvegarde. Les rendus ne garantissent pas la compatibilité des pièces.',
                  )}
                </p>
                <button className="primary" onClick={source.show}>
                  <Upload />
                  {t('Upload photo', 'Importer')}
                </button>
                <button onClick={() => go({ ...demo(), id: uid() })}>
                  {t('Try the demo', 'Essayer la démo')}
                </button>
                <a href={github}>GitHub ↗</a>
              </>
            )}
            {dialog === 'garage' && collection && (
              <GarageDetails
                key={collection.id}
                p={collection}
                t={t}
                notify={notify}
                back={() => inspect(undefined)}
                go={go}
                change={(v) => {
                  inspect(v)
                  setItems((old) => old.map((x) => (x.id === v.id ? v : x)))
                  if (v.id === p.id) setP(v)
                  else void projects.put(v).catch(() => notify(t('Storage full', 'Stockage plein')))
                }}
              />
            )}
            {dialog === 'garage' && !collection && (
              <>
                <div className="row gap-2">
                  <button onClick={source.show}>
                    <Plus />
                    {t('Import photo or project', 'Importer une photo ou un projet')}
                  </button>
                  <button onClick={() => go({ ...demo(), id: uid() })}>{t('Demo car', 'Démo')}</button>
                </div>
                <div className="cars">
                  {!items.length && (
                    <span role="status">{t('Loading garage…', 'Chargement du garage…')}</span>
                  )}
                  {items.map((v) => (
                    <div key={v.id}>
                      <button className="car" onClick={() => go(v)}>
                        <img src={v.versions[v.index].image} />
                        {v.title}
                      </button>
                      <div className="row">
                        <button className="viewHistory" onClick={() => inspect(v)}>
                          {v.others?.length
                            ? v.others.length + 1 + t(' views', ' vues')
                            : v.versions.length + ' versions'}{' '}
                          · {t('Builds', 'Préparations')}
                          <ChevronRight />
                        </button>
                        <span className="grow" />
                        <button
                          className="plain square"
                          title={t('Favorite', 'Favori')}
                          onClick={async () => {
                            const next = { ...v, favorite: !v.favorite }
                            await projects.put(next)
                            if (p.id === v.id) setP(next)
                            setItems((old) =>
                              old
                                .map((x) => (x.id === v.id ? next : x))
                                .sort((a, b) => +b.favorite - +a.favorite),
                            )
                          }}
                        >
                          <Heart fill={v.favorite ? 'var(--accent)' : 'none'} />
                        </button>
                        <button
                          className="plain square"
                          title={t('Duplicate', 'Dupliquer')}
                          onClick={() => duplicate(v)}
                        >
                          <Copy />
                        </button>
                        <button
                          className="plain square"
                          title={t('Delete', 'Supprimer')}
                          onClick={async () => {
                            if (confirm(t('Delete this project?', 'Supprimer ce projet ?'))) {
                              await projects.delete(v.id)
                              if (p.id === v.id) {
                                go((await projects.toArray())[0] || demo())
                              } else refresh()
                            }
                          }}
                        >
                          <Trash2 />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            {dialog === 'compare' && (
              <>
                <p>
                  {t(
                    'Pick the version to compare with the current photo, then use Compare on the image.',
                    'Choisissez la version de référence puis utilisez Comparer sur l’image.',
                  )}
                </p>
                <div className="cars">
                  {p.versions.map((v, i) => (
                    <button
                      className={'car ' + (i === baseIndex ? 'sel' : '')}
                      key={i}
                      disabled={i === p.index}
                      onClick={() => {
                        baseSelect(i)
                        open('')
                      }}
                    >
                      <img src={v.image} />
                      {v.name}
                    </button>
                  ))}
                </div>
              </>
            )}
            {dialog === 'export' && (
              <>
                {!!p.others?.length && (
                  <button onClick={() => openViews('show')}>
                    <Images />
                    {t('Showroom & video', 'Showroom et vidéo')}
                  </button>
                )}
                <button onClick={versionActions(p.index).sheet}>
                  <Download />
                  {t('Download build sheet', 'Télécharger la fiche de préparation')}
                </button>
                <img className="banner" src={src} />
                {quick.image ? (
                  <button onClick={keepPreview}>
                    {t(
                      'Save preview as a version before exporting',
                      'Enregistrer l’aperçu comme version avant l’export',
                    )}
                  </button>
                ) : (
                  !!count && (
                    <small>
                      {t(
                        'Export includes the saved version only. Generate a render to include pending changes.',
                        'L’export contient la version enregistrée. Générez le rendu pour inclure les modifications en attente.',
                      )}
                    </small>
                  )
                )}
                <div className="row gap-2">
                  {['png', 'jpeg', 'webp'].map((f) => (
                    <button key={f} className={format === f ? 'sel' : ''} onClick={() => setFormat(f)}>
                      {f.toUpperCase()}
                    </button>
                  ))}
                </div>
                <label className="row gap-2">
                  <input type="checkbox" checked={pair} onChange={(e) => setPair(e.target.checked)} />
                  {t('Before / after split', 'Montage avant / après')}
                </label>
                <div className="row gap-2">
                  <button className="primary grow" onClick={() => download()}>
                    <Download />
                    {t('Download image', 'Télécharger')}
                  </button>
                  {!!navigator.share && (
                    <button onClick={() => download(true)}>
                      <Share2 />
                      {t('Share', 'Partager')}
                    </button>
                  )}
                </div>
                <button
                  onClick={() => {
                    try {
                      save(archive(p), 'project.opencarmods')
                    } catch {
                      notify(t('Project exceeds 100 MB', 'Projet supérieur à 100 Mo'))
                    }
                  }}
                >
                  <FolderOpen />
                  {t('Save project file', 'Exporter le projet')}
                </button>
                <small>
                  {t(
                    'Project files include all views, photos, saved settings, reference photos, prompts, vehicle and shopping links. Share images only to keep the original private.',
                    'Le projet inclut toutes les vues, les photos, réglages sauvegardés, références, consignes, le véhicule et la liste d’achat. Partagez uniquement l’image pour conserver l’original privé.',
                  )}
                </small>
              </>
            )}
            {dialog === 'quick' && (
              <>
                <div className="reviewPics">
                  {[src, ...refs].map((s, i) => (
                    <img key={i} src={s} alt="" />
                  ))}
                </div>
                {(area.available || area.manual) && protection(true)}
                {quick.model && typicalTime(provider, true) !== null && (
                  <small className="timingNote">
                    {t('Average preview time', 'Temps moyen des aperçus')} ·{' '}
                    {typicalTime(provider, true)} s
                  </small>
                )}
                {!connected || !quick.model ? (
                  <>
                    <p className="connectionNotice">
                      {connected
                        ? t(
                            'Quick previews require OpenAI GPT Image, Gemini or OpenRouter. You can still render with this connection.',
                            'Les aperçus rapides nécessitent OpenAI GPT Image, Gemini ou OpenRouter. Votre connexion permet le rendu final.',
                          )
                        : t(
                            'Connect OpenAI, Gemini or OpenRouter to try your changes on this photo.',
                            'Connectez OpenAI, Gemini ou OpenRouter pour essayer vos choix sur cette photo.',
                          )}
                    </p>
                    <button className="primary" onClick={() => connect()}>
                      <Plug />
                      {t('Connect AI', 'Connecter une IA')}
                    </button>
                    {connected && (
                      <button onClick={() => review()}>
                        {t('Review changes', 'Vérifier les choix')}
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button onClick={() => connect()}>
                      <PlugZap />
                      {providers[provider]} ·{' '}
                      {provider === 'openai'
                        ? t('Low · JPEG', 'Basse qualité · JPEG')
                        : 'Flash · 512 px'}
                      <ChevronRight />
                    </button>
                    <small>{quick.model}</small>
                    <p>
                      {t(
                        'This sends the photos above and all selected changes to the preview model. Each preview may cost credits. You can keep it or generate a separate final render that may look different.',
                        'Les photos ci-dessus et tous vos choix seront envoyés au modèle indiqué. Chaque aperçu peut coûter des crédits. Vous pourrez le conserver ou générer un rendu final qui pourra différer.',
                      )}
                    </p>
                    {lines.length > 0 && (
                      <small>
                        {t(
                          'The full photo is sent. Only the blue area will change.',
                          'La photo entière est envoyée. Seule la zone bleue sera modifiée.',
                        )}
                      </small>
                    )}
                    {draft.refinements?.trim() && <p className="reviewDetails">{draft.refinements}</p>}
                    <label className="autoPreview">
                      <input
                        type="checkbox"
                        checked={automatic}
                        onChange={(e) => {
                          setAutomatic(e.target.checked)
                          localStorage.setItem('autoPreview', e.target.checked ? 'on' : 'off')
                        }}
                      />
                      {t('Auto preview for this photo', 'Aperçu auto pour cette photo')}
                    </label>
                    {automatic && (
                      <small>
                        {t(
                          'After a short pause, each new selection sends another paid request. Stopping cannot guarantee a refund.',
                          'Après une courte pause, chaque nouvelle sélection déclenche un autre envoi payant. L’arrêt ne garantit pas de remboursement.',
                        )}
                      </small>
                    )}
                    <button
                      className="primary"
                      onClick={() => {
                        setDetails(false)
                        open('')
                        void quick.start(automatic)
                      }}
                    >
                      <Aperture />
                      {automatic
                        ? t('Start auto preview', 'Démarrer les aperçus auto')
                        : t('Generate preview', 'Générer l’aperçu')}
                    </button>
                  </>
                )}
              </>
            )}
            {dialog === 'review' && (
              <>
                {busy ? (
                  <RenderProgress
                    t={t}
                    src={src}
                    provider={providers[assistant ? 'claude' : provider]}
                    assistant={assistant}
                    cancel={() => ctrl.current?.abort()}
                  />
                ) : (
                  <>
                    <div className="reviewPics">
                      {[src, ...refs].map((s, i) => (
                        <img key={i} src={s} />
                      ))}
                    </div>
                    {!assistant && (area.available || area.manual) && protection(true)}
                    {!assistant && p.index > 0 && (
                      <button
                        className="plain useOriginal"
                        onClick={() => {
                          const { build, gap } = replay(p, p.index, draft)
                          if (
                            gap &&
                            !confirm(
                              t(
                                'Only recorded settings can be carried over. The original may contain unredacted details. Continue?',
                                'Seuls les réglages enregistrés seront repris. L’original peut contenir des détails non masqués. Continuer ?',
                              ),
                            )
                          )
                            return
                          go({ ...p, index: 0, draft: { ...build, lines: [] } })
                        }}
                      >
                        <RotateCcw />
                        {t('Move settings to original', 'Reprendre les réglages sur l’original')}
                      </button>
                    )}
                    {!assistant && typicalTime(provider) !== null && (
                      <small className="timingNote">
                        {t('Recent average for this model', 'Moyenne récente pour ce modèle')} ·{' '}
                        {typicalTime(provider)} s
                      </small>
                    )}
                    <div className="reviewList">
                      {changes.map(({ index, description }) => (
                        <div key={index} className="row">
                          <b>{index === 8 ? 'Inspiration' : fields[index].name}</b>
                          <span>
                            {index === 7
                              ? photos.map((p, i) => i + 1 + ' · ' + partName(p, t)).join(', ')
                              : description}
                          </span>
                        </div>
                      ))}
                    </div>
                    {draft.refinements?.trim() && (
                      <div className="reviewDetails">
                        <b>{t('Additional details', 'Précisions')}</b>
                        <p>{draft.refinements.trim()}</p>
                      </div>
                    )}
                    <details open={assistant === false && prompt !== brief(working)}>
                      <summary>
                        {t('View generated instructions', 'Voir les instructions générées')}
                      </summary>
                      <p className="instructions">{prompt}</p>
                    </details>
                    {!connected && !assistant && (
                      <p className="connectionNotice">
                        {t(
                          'No image provider connected. Connect your account or API key, or transfer manually to ChatGPT below.',
                          'Aucune IA d’image connectée. Utilisez votre compte, une clé API ou le transfert manuel vers ChatGPT ci-dessous.',
                        )}
                      </p>
                    )}
                    {(connected || assistant) && (
                      <button onClick={() => connect(true)} className="wide">
                        <PlugZap />
                        {assistant ? 'Claude' : AI}
                        <ChevronRight />
                      </button>
                    )}
                    {(connected || assistant) && (
                      <small>
                        {t(
                          'Sends only the images above and this prompt to',
                          'Envoi des images ci-dessus et de la consigne à',
                        )}{' '}
                        {providers[assistant ? 'claude' : provider]} ·{' '}
                        {models[assistant ? 'claude' : provider]}{' '}
                        {assistant && claudeRouter
                          ? 'via OpenRouter.'
                          : assistant || !['codex', 'openrouter'].includes(provider)
                            ? t('via our stateless relay.', 'via notre relais sans stockage.')
                            : '.'}{' '}
                        {t(
                          'Provider quotas or charges apply.',
                          'Quotas et tarifs du fournisseur applicables.',
                        )}{' '}
                        {lines.length > 0 &&
                          t(
                            'The whole photo is sent. Only the blue area will change.',
                            'La photo entière est envoyée. Seule la zone bleue sera modifiée.',
                          )}
                      </small>
                    )}
                    {rate && (
                      <small>
                        OpenRouter · {t('Indicative output rate', 'Tarif indicatif en sortie')} {rate}
                      </small>
                    )}
                    {connected &&
                      choice &&
                      provider === 'openrouter' &&
                      !assistant &&
                      choice.max < refs.length + 1 && (
                        <p>
                          {t(
                            'Too many references for this model.',
                            'Trop de références pour ce modèle.',
                          )}
                        </p>
                      )}
                    <button
                      disabled={
                        loading ||
                        !prompt.trim() ||
                        !!(
                          connected &&
                          !assistant &&
                          provider === 'openrouter' &&
                          choice &&
                          choice.max < refs.length + 1
                        )
                      }
                      className="primary"
                      onClick={run}
                    >
                      <ArrowRight />
                      {!hasKey(assistant ? 'claude' : provider)
                        ? t('Connect AI', 'Connecter une IA')
                        : assistant
                          ? t('Refine prompt', 'Améliorer la consigne')
                          : t('Send & generate', 'Envoyer et générer')}
                    </button>
                    {assistant && (
                      <button onClick={() => assist(false)}>
                        {t('Back to review', 'Retour au récapitulatif')}
                      </button>
                    )}
                    {!assistant && hasKey('claude') && prompt === brief(working) && (
                      <button onClick={() => assist(true)}>
                        {t('Optional analysis with Claude', 'Analyse facultative avec Claude')}
                      </button>
                    )}
                    <details
                      open={manual}
                      onToggle={(e) => transfer(e.currentTarget.open)}
                      ref={(e) => {
                        if (e && manual) e.scrollIntoView({ block: 'nearest' })
                      }}
                    >
                      <summary>
                        {t('Manual transfer to ChatGPT', 'Transfert manuel vers ChatGPT')}
                      </summary>
                      <p>
                        {t(
                          'Copy the brief, download the source, upload it and any references in ChatGPT, then import the result here.',
                          'Copiez la consigne, téléchargez la source, joignez-la avec les références dans ChatGPT, puis importez le résultat.',
                        )}
                      </p>
                      <button
                        onClick={() =>
                          navigator.clipboard
                            .writeText(prompt)
                            .then(() => notify('✓'))
                            .catch(() => notify('Clipboard unavailable'))
                        }
                      >
                        <Copy />
                        {t('Copy prompt', 'Copier la consigne')}
                      </button>
                      <a
                        className="chatTransfer"
                        href="https://chatgpt.com/"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t('Open ChatGPT', 'Ouvrir ChatGPT')} ↗
                      </a>
                      <button
                        onClick={async () =>
                          save(await exported(src, undefined, 'image/png'), 'source.png')
                        }
                      >
                        <Download />
                        {t('Source image', 'Photo source')}
                      </button>
                      {refs.map((ref, i) => (
                        <button
                          key={i}
                          onClick={async () =>
                            save(
                              await exported(ref, undefined, 'image/png'),
                              'reference-' + (i + 1) + '.png',
                            )
                          }
                        >
                          <Download />
                          {t('Reference ', 'Référence ')}
                          {i + 1}
                        </button>
                      ))}
                      <button onClick={() => edited.current?.click()}>
                        <Upload />
                        {t('Import result', 'Importer le rendu')}
                      </button>
                    </details>
                  </>
                )}
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {(!ready || loading) && (
        <div className="fileBusy" role="status">
          <LoaderCircle />
          {!ready
            ? t('Opening studio…', 'Ouverture du studio…')
            : t('Preparing images…', 'Préparation des images…')}
        </div>
      )}
      {msg && (
        <div role="status" className="toast">
          {msg}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && !desktop && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js').catch(() => {})
