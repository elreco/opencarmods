import { signedExports } from './branding'
import { ColorField } from './ColorField'
import { Tips } from './Tips'
import { NewVersion } from './NewVersion'
import { CabinForm } from './CabinForm'
import { cabinBuild } from './interior'
import { example } from './examples'
import { switchVersion } from './views'
import { useCallback, useLayoutEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { StageJobs, type StageJob } from './stageJob'
import { ProviderMark } from './ProviderMark'
import { VersionInfo } from './VersionInfo'
import { priceNote } from './editors'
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
import { useSceneBatch } from './SceneBatch'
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
  ListChecks,
  Layers,
  PencilLine,
  ImagePlus,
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
import './studioControls.css'
import { projects, uid, demo, useLang, type Project } from './storage'
import { ExportPanel } from './ExportPanel'
import { RenderProgress } from './RenderProgress'
import { useQuickPreview } from './useQuickPreview'
import { Wheel, PartIcon } from './Automotive'
import { Canvas } from './Canvas'
import { PhotoType } from './PhotoType'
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
import './cabin.css'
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
  const [picking, setPicking] = useState(false)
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
  const [selectedTool, tab] = useState(0),
    [list, setList] = useState<Choice[]>([])
  type AreaAction = 'edit' | 'auto' | 'full' | 'flip'
  const [pendingArea, setPendingArea] = useState<AreaAction>('edit')
  const [redaction, previewRedaction] = useState('')
  const [paint, setPaint] = useState(false)
  useEffect(() => {
    if (dialog !== 'redact') previewRedaction('')
  }, [dialog])
  const [loading, setLoading] = useState(false)
  const [returnDialog, resume] = useState('')
  const [automatic, setAutomatic] = useState(() => localStorage.getItem('autoPreview') !== 'off')
  const [provider, selectProvider] = useState<Provider>('openrouter'),
    [busy, wait] = useState(false),
    [prompt, setPrompt] = useState(''),
    [assistant, assist] = useState(false)
  const [partial, showPartial] = useState<{ image: string; index: number }>()
  const [title, rename] = useState(''),
    [comparison, setComparison] = useState<{ version: Version; index: number; live: boolean }>()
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
    src = current.image
  const redacted =
    p.index > 0 &&
    (current.redacted ||
      (!current.recipe && !current.prompt && ['Redacted', 'Masqué'].includes(current.name)))
  const redactionBase =
    current.sourceIndex !== undefined && current.sourceIndex < p.index
      ? current.sourceIndex
      : p.index - 1
  const interior = !!p.interior
  const cat = interior ? (selectedTool >= 19 ? selectedTool : 19) : selectedTool < 19 ? selectedTool : 0
  const savedBuild = useMemo(() => replay(p, p.index), [p.versions, p.index, p.interior])
  const applied = savedBuild.build.mods
  const draft = p.draft ?? emptyDraft
  const sourceVersion =
    current.recipe && current.sourceIndex !== undefined && current.sourceIndex < p.index
      ? p.versions[current.sourceIndex]
      : undefined
  const area = useProtection(
    current,
    draft,
    p.protectedIndex === p.index ? p.vehicle?.protectedAreas : undefined,
    sourceVersion,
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
    if (cabinBuild(value) !== interior) return
    const next = { ...value, lines: [] }
    if (automatic && connected) quick.request(next)
    setP({ ...p, draft: next, updated: Date.now() })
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
    tool = fields[cat]
  const tools = interior ? fields.slice(19, 28) : all
  const effectiveBuild = p.draft ? replay(p, p.index, draft).build : savedBuild.build
  const effective = effectiveBuild.mods
  const savedParts = effectiveBuild.parts.filter(
    (part) =>
      savedBuild.build.parts.includes(part) &&
      (cat === 7 ||
        (cat === 1 && part.target === 13) ||
        (cat === 2 && part.target === 1) ||
        (cat === 3 && ((part.target >= 2 && part.target <= 6) || [10, 11].includes(part.target))) ||
        (cat === 5 && [7, 8].includes(part.target)) ||
        (cat === 6 && [9, 12].includes(part.target))),
  )
  const changes = selections(draft, t)
  const count = changes.length
  const matchingViews = p.others?.filter((v) => !!v.interior === interior) ?? []
  const syncMode =
    !count && !paint && matchingViews.length
      ? current.recipe
        ? 'sync'
        : matchingViews.some((v) => v.versions[v.index].recipe)
          ? 'from'
          : undefined
      : undefined
  const { option, hex, amount, camber } = effective[cat] ?? {}
  const colorName = hex ? names[colors.indexOf(hex)] || hex : t('Original color', 'Couleur d’origine')
  const summary =
    draft.style || (count === 1 ? changes[0].description : count + t(' changes', ' modifications'))
  const choice = list.find((m) => m.id === models.openrouter)
  const connected = hasKey(provider)
  const preview = useQuickPreview({
    project: p,
    provider,
    draft: working,
    enabled:
      !area.pending &&
      !area.failed &&
      ready &&
      count > 0 &&
      connected &&
      p.versions.length < 100 &&
      !(provider === 'openrouter' && choice && choice.max < refs.length + 1),
    paused: picking || !!dialog || paint || busy || loading || details,
    list,
    t,
    notify,
  })
  // A completed draft survives refresh and view changes before it becomes a version.
  const [inspected, inspectBase] = useState<Project['draft']>()
  const shot = preview.image || preview.previous
  const viewingBase = !!shot && !!p.draft && inspected === p.draft
  const quick = viewingBase
    ? { ...preview, image: undefined, previous: undefined, auto: false }
    : preview
  useLayoutEffect(() => {
    const image = preview.image
    if (!image || !p.draft || p.draft.result?.image === image) return
    setP((prev) =>
      prev.draft && prev.draft === p.draft
        ? { ...prev, draft: { ...prev.draft, result: { image, timing: preview.timing } } }
        : prev,
    )
  }, [p.draft, preview.image, preview.timing])
  const directRender =
    connected &&
    !area.failed &&
    p.versions.length < 100 &&
    !(provider === 'openrouter' && choice && choice.max < refs.length + 1)
  const preparing =
    quick.auto && !quick.image && !quick.loading && !paint && !details && !picking && !dialog
  const liveResult = !!quick.image
  const explicit = comparison?.version === current && comparison.live === liveResult
  const parent = current.sourceIndex
  const baseIndex = explicit
    ? comparison.index
    : liveResult
      ? p.index
      : parent !== undefined && parent < p.index
        ? parent
        : p.index === 0
          ? p.versions.length - 1
          : 0
  const base = p.versions[baseIndex]?.image ?? p.versions[0].image
  function autoMode(on: boolean) {
    setAutomatic(on)
    localStorage.setItem('autoPreview', on ? 'on' : 'off')
    if (!on) quick.stop()
    else if (connected && p.draft && count) quick.request(p.draft)
  }
  const lastView = useRef<{ inside?: Version; outside?: Version }>({})
  useEffect(() => {
    lastView.current[interior ? 'inside' : 'outside'] = p.versions[0]
  }, [interior, p.versions])
  function changeType(inside: boolean) {
    const all = viewsOf(p)
    const previous = lastView.current[inside ? 'inside' : 'outside']
    let index = all.findIndex((v) => v.versions[0] === previous && !!v.interior === inside)
    if (index < 0) index = all.findIndex((v) => !!v.interior === inside)
    if (index < 0) return openViews('missing')
    go(withViews(p, all, index))
  }
  const selectedRow = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = selectedRow.current
    if (row) row.scrollIntoView({ block: 'nearest' })
  }, [cat, mods, photos])
  function update(patch: Partial<typeof draft>) {
    const next = { ...draft, ...patch, result: undefined }
    if (!next.inspiration && !next.parts.length && !Object.keys(next.mods).length) {
      delete next.style
      delete next.unrestricted
      delete next.flipSide
      delete next.refinements
      setDetails(false)
    }
    if (
      automatic &&
      connected &&
      !paint &&
      !('flipSide' in patch) &&
      !('lines' in patch) &&
      (!patch.parts || patch.mods) &&
      !next.unrestricted
    )
      quick.request(next)
    setP({ ...p, draft: next })
  }
  function applyPart({ item, image }: Listing) {
    if (interior) return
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
    notify(t('Part added to your build.', 'Pièce ajoutée à la préparation.'))
  }
  function change(values: Settings) {
    const settings = { ...effective[cat], ...values }
    if (
      cat === 4 &&
      !settings.amount &&
      !settings.camber &&
      (settings.option === undefined || settings.option < 2)
    )
      return remove(cat)
    if (cat === 4 && settings.amount && settings.option === undefined) settings.option = 0
    if (cat === 2 && settings.option !== undefined) settings.amount ??= 20
    if (Object.entries(values).every(([key, v]) => effective[cat]?.[key as keyof Settings] === v)) return
    if (sameSettings(applied[cat], settings)) return remove(cat)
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
  function sameSettings(a: Settings | undefined, b: Settings) {
    return !!a && (['hex', 'amount', 'option', 'camber'] as const).every((k) => a[k] === b[k])
  }
  function setExtra(key: number, settings: Settings) {
    if (sameSettings(effective[key], settings)) return
    if (sameSettings(applied[key], settings)) return remove(key)
    const keep = photos.filter((part) => part.target !== targetFor[key] || !part.product)
    update({
      mods: { ...mods, [key]: settings },
      ...override(key),
      ...(keep.length !== photos.length && { parts: keep }),
    })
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
    resume(fromReview ? 'review' : '')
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
    setComparison(undefined)
    const drafts = Object.fromEntries(
      Object.entries(p.drafts ?? {})
        .filter(([id]) => +id !== deleting)
        .map(([id, d]) => [remap(+id), d]),
    )
    const restored = drafts[index]
    delete drafts[index]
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
      drafts,
      draft: p.index === deleting ? restored : p.draft,
    })
    setPaint(false)
    open('')
  }
  function startVersion(original: boolean, from?: number) {
    const target = switchVersion(p, original ? 0 : p.index)
    if (
      target.draft &&
      (selections(target.draft, t).length || target.draft.lines.length) &&
      !confirm(
        t(
          'Replace the pending changes on this base?',
          'Remplacer les modifications en attente sur cette base ?',
        ),
      )
    )
      return
    const replayed = from === undefined ? undefined : replay(p, from)
    quick.stop()
    go({
      ...target,
      draft: replayed ? { ...replayed.build, lines: [] } : undefined,
      updated: Date.now(),
    })
    notify(
      replayed?.gap
        ? t(
            'Only recorded settings restored. Check the original for private details.',
            'Réglages disponibles repris. Vérifiez les détails privés sur l’original.',
          )
        : replayed
          ? t(
              'Settings ready. Check them before rendering.',
              'Réglages repris. Vérifiez-les avant le rendu.',
            )
          : t(
              'Select changes for your new version.',
              'Choisissez les modifications de votre nouvelle version.',
            ),
    )
  }
  function versionActions(i: number) {
    return {
      t,
      id: i,
      locked: busy || quick.loading || loading,
      rebuild:
        p.versions[i].recipe && cabinBuild(p.versions[i].recipe!) === interior
          ? () => startVersion(true, i)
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
        setScene(p.defaultScene || 1)
        open('scene')
      },
      download: async () => {
        try {
          save(
            await exported(p.versions[i].image, undefined, 'image/png', signedExports()),
            'opencarmods-' + i + '.png',
          )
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
  const [job, stage] = useState<StageJob>()
  // Keep the configuration and cancellation handlers alive while Radix releases
  // its focus trap and unmounts the dialog during a render.
  const [panel] = useState(() => {
    const el = document.createElement('div')
    el.style.display = 'contents'
    return el
  })
  const mountPanel = useCallback(
    (node: HTMLDivElement | null) => {
      if (node) node.appendChild(panel)
      else panel.remove()
    },
    [panel],
  )
  const batch = useSceneBatch(t, provider, choice, setP, wait, open, stage, notify)
  async function tryDemo(id: 'm4' | '911') {
    setLoading(true)
    try {
      const car = await example(id)
      go(car)
      setComparison({ version: car.versions[car.index], index: 0, live: false })
    } catch {
      notify(t('Could not load the demo.', 'Impossible de charger la démo.'))
    } finally {
      setLoading(false)
    }
  }
  function go(project: Project, scene = 0) {
    setDetails(false)
    inspectBase(undefined)
    if (project.id !== p.id || !!project.interior !== interior) switchTool(0)
    setPaint(false)
    quick.stop()
    setComparison(undefined)
    setP(project)
    if (scene && connected) void batch.start(project)
    else open('')
  }
  function choose(index: number) {
    if (index === p.index) return
    inspectBase(undefined)
    setPaint(false)
    quick.stop()
    setDetails(false)
    setComparison(undefined)
    setP({ ...switchVersion(p, index), updated: Date.now() })
  }
  function withResult(
    image: string,
    name: string,
    instruction?: string,
    timing?: Version['timing'],
  ): Project {
    return {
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
    }
  }
  const rail = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = rail.current
    const target = el?.querySelector<HTMLElement>('.chosen')
    if (!el || !target) return
    if (target.offsetLeft < el.scrollLeft + 3) el.scrollLeft = target.offsetLeft - 3
    else if (target.offsetLeft + target.offsetWidth + 3 > el.scrollLeft + el.clientWidth)
      el.scrollLeft = target.offsetLeft + target.offsetWidth + 3 - el.clientWidth
  }, [p.index, current, shot, viewingBase])
  function versionTile(v: Version, i: number) {
    const chosen = p.index === i && (!shot || viewingBase)
    return (
      <VersionMenu key={i} {...versionActions(i)}>
        <button
          aria-pressed={chosen}
          data-tip={
            (chosen
              ? t('Current version', 'Version active')
              : t('Use this version', 'Utiliser cette version')) +
            ' · ' +
            v.name
          }
          aria-label={t('Version ', 'Version ') + (i + 1) + ' · ' + v.name}
          className={chosen ? 'chosen' : ''}
          onClick={() => {
            choose(i)
            inspectBase(i === p.index ? (shot ? p.draft : undefined) : p.drafts?.[i])
          }}
        >
          <img src={v.image} alt="" />
          {chosen && (
            <i>
              <Check />
            </i>
          )}
          <span>{!i ? t('Original', 'Original') : v.name}</span>
        </button>
      </VersionMenu>
    )
  }
  const autosaving =
    !!quick.image &&
    !quick.loading &&
    !paint &&
    !busy &&
    !loading &&
    !dialog &&
    !details &&
    !picking &&
    p.versions.length < 100
  useEffect(() => {
    if (!autosaving) return
    const id = window.setTimeout(() => {
      keepPreview()
    }, 15000)
    return () => window.clearTimeout(id)
  }, [p, quick.image, autosaving])
  function keepPreview() {
    quick.stop()
    if (quick.image) add(quick.image, summary, brief(working), quick.timing)
  }
  function add(image: string, name: string, instruction?: string, timing?: Version['timing']) {
    if (p.versions.length >= 100) {
      notify(t('Project full. Start a new project.', 'Projet plein. Créez un projet.'))
      return
    }
    setDetails(false)
    setP(withResult(image, name, instruction, timing))
    setPaint(false)
    if (dialog !== 'export' && dialog !== 'views') open('')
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
    void Promise.all([project, access])
      .then(async () => {
        const link = new URL(location.href)
        const id = link.searchParams.get('demo')
        if (id === '911' || id === 'm4') {
          link.searchParams.delete('demo')
          history.replaceState(history.state, '', link.href)
          await tryDemo(id)
        }
      })
      .finally(() => loaded(true))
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
      p.draft.result ||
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
        picking ||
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
  const source = usePhotoImport(
    t,
    dialog,
    open,
    go,
    ready && !busy && !loading,
    dialog === 'ai' && returnDialog === 'importPhoto',
  )
  function duplicate(v: Project) {
    go({ ...v, id: uid(), title: v.title.slice(0, 110) + t(' copy', ' copie'), updated: Date.now() })
  }
  function changeArea(action: AreaAction) {
    if (busy || loading || quick.loading) return
    if (quick.image || (area.manual && action !== 'edit')) {
      setPendingArea(action)
      open('changeArea')
      return
    }
    applyArea(action)
  }
  function applyArea(action: AreaAction, saveCopy = false) {
    const saved = saveCopy && quick.image
    // Keep editing the same base with the same choices. Switching to the
    // saved version here would apply those choices to the render twice.
    const project = saved
      ? {
          ...p,
          versions: withResult(saved, summary, brief(working), quick.timing).versions,
          updated: Date.now(),
        }
      : p
    quick.stop()
    const inReview = dialog === 'review'
    if (action === 'edit') {
      if (area.pending || area.failed)
        setP({ ...project, draft: { ...draft, result: undefined, unrestricted: true } })
      else if (saved) setP(project)
      setPaint(true)
    } else {
      const next =
        action === 'flip'
          ? { ...draft, flipSide: !draft.flipSide }
          : { ...draft, lines: [], unrestricted: action === 'full', flipSide: false }
      setP({ ...project, draft: { ...next, result: undefined } })
      if (inReview && action !== 'auto') {
        setPrompt(brief(action === 'flip' ? { ...working, lines: area.flipped() } : next))
        return
      }
    }
    open('')
    if (saved)
      notify(t('Version saved. Editing the same base.', 'Version enregistrée. Même photo de départ.'))
  }
  function protection(review: boolean) {
    return (
      <Protection
        src={src}
        area={area}
        t={t}
        review={review}
        disabled={quick.loading || loading || busy}
        edit={() => changeArea('edit')}
        flip={() => changeArea('flip')}
        reset={() => changeArea('auto')}
        disable={() => changeArea('full')}
      />
    )
  }
  useEffect(() => {
    if (area.automatic && dialog === 'review' && !busy) setPrompt(brief(working))
  }, [area.automatic])
  const autoEligible = connected && !assistant && !manual && prompt === brief(working)
  function renderSelection() {
    if (viewingBase) return inspectBase(undefined)
    // Pointer capture commits each stroke to the draft. Leave the overlay before
    // starting the request so progress and intermediate frames are visible.
    if (quick.image || !directRender || (lines.length && !hasSelection(lines))) return review()
    setPaint(false)
    setDetails(false)
    if (automatic) void quick.start(true)
    else void run(brief(working), false)
  }
  function review(chat = false) {
    if (quick.image && !chat) return keepPreview()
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
    setPaint(false)
    quick.stop()
    assist(false)
    setPrompt(brief(working))
    open('review')
  }
  async function run(instruction: string, analysis: boolean) {
    if (!count || ctrl.current || loading || area.pending || area.failed || quick.loading) return
    setPaint(false)
    if (dialog === 'review' && autoEligible && automatic) {
      setDetails(false)
      open('')
      void quick.start(true)
      return
    }
    quick.stop()
    const id = analysis ? 'claude' : provider
    if (!hasKey(id)) {
      connect(true)
      return
    }
    if (!analysis) {
      setDetails(false)
      open('')
    }
    const abort = new AbortController()
    ctrl.current = abort
    showPartial(undefined)
    show('')
    wait(true)
    try {
      const result = await generate(
        id,
        [src, ...refs],
        instruction,
        AbortSignal.any([abort.signal, AbortSignal.timeout(310000)]),
        choice,
        analysis
          ? undefined
          : async (frame) => {
              try {
                const image = await composite(src, frame, lines, true)
                if (!abort.signal.aborted)
                  showPartial((prev) => ({ image, index: (prev?.index ?? 0) + 1 }))
              } catch {
                /* Wait for the next complete frame. */
              }
            },
      )
      if (abort.signal.aborted) return
      if (analysis) {
        if (typeof result.prompt !== 'string' || !result.prompt.trim() || result.prompt.length > 5000)
          throw Error()
        setPrompt(result.prompt)
        assist(false)
        return
      }
      const image = await composite(src, result.image, lines, false, interior)
      if (!abort.signal.aborted) add(image, summary, instruction, result.timing)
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
      showPartial(undefined)
      wait(false)
    }
  }
  const rendering = !!job || (busy && !dialog && !!ctrl.current)
  const headings: Record<string, string> = {
    views: t('My views', 'Mes vues'),
    styling: t('Style studio', 'Studio de styles'),
    scene: t('Change background', 'Changer le décor'),
    redact: t('Hide private details?', 'Masquer les détails privés ?'),
    changeArea: quick.image
      ? t('Keep this render?', 'Garder ce rendu ?')
      : t('Clear the painted area?', 'Effacer la zone peinte ?'),
    deleteVersion: t('Delete version?', 'Supprimer la version ?'),
    importPhoto: t('New project', 'Nouveau projet'),
    parts: t('Parts & budget', 'Pièces et budget'),
    versionInfo: 'Versions',
    ai: t('Studio model & connections', 'Modèle du studio et connexions'),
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
  const AI = connected ? providers[provider] : t('Connect AI', 'Connecter une IA')

  const picker = (i: number) =>
    change({ option: i, ...(cat === 4 && amount === undefined ? { amount: 30 } : {}) })
  const swatch = (v: string) => {
    if (/^#[0-9a-f]{6}$/i.test(v)) change({ hex: v.toUpperCase() })
  }
  return (
    <div>
      <Tips />
      {source.dragging && (
        <div className="dragTarget">
          <span>
            <ImagePlus />
            {source.picked
              ? t('Drop to add views', 'Déposez pour ajouter des vues')
              : t('Drop to start a project', 'Déposez pour créer un projet')}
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
              add(await composite(src, await readPhoto(f), lines, false, interior), summary, prompt)
            } catch {
              error()
            } finally {
              setLoading(false)
            }
          }
        }}
      />
      <header inert={!ready || loading || rendering}>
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
              aria-label={t('Style Studio', 'Studio de styles')}
              data-tip={t('Style Studio', 'Studio de styles')}
              aria-haspopup="dialog"
              disabled={quick.loading}
              onClick={() => styles('looks')}
            >
              <PanelsTopLeft />
              <span>{t('Style Studio', 'Studio de styles')}</span>
            </button>
            <button
              aria-haspopup="dialog"
              aria-label="Garage"
              data-tip="Garage"
              onClick={() => open('garage')}
            >
              <Warehouse />
              <span>Garage</span>
            </button>
            {!interior && (
              <button
                className="listLink"
                aria-haspopup="dialog"
                aria-label={t('Shop', 'Achats')}
                data-tip={t(
                  'Shop · Catalog, shopping list and costs',
                  'Achats · Catalogue, liste et budget',
                )}
                onClick={() => browse(p.shopping?.length ? 'list' : 'catalog')}
              >
                <ShoppingBag />
                <span>
                  {t('Shop', 'Achats')}
                  {!!p.shopping?.length && ' · ' + p.shopping.length}
                </span>
              </button>
            )}
          </nav>
          <div className="row controls">
            <a
              aria-label={t('Star on GitHub', 'Étoiler sur GitHub')}
              data-tip={t('Star on GitHub', 'Étoiler sur GitHub')}
              className="git"
              href={github}
              target="_blank"
              rel="noreferrer"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" stroke="none">
                <path d="M12 .7A11.5 11.5 0 0 0 8.36 23.1c.58.1.79-.25.79-.55v-2.14c-3.23.7-3.91-1.36-3.91-1.36-.53-1.34-1.29-1.69-1.29-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.04 1.77 2.71 1.26 3.38.96.1-.75.4-1.26.74-1.55-2.58-.3-5.3-1.29-5.3-5.75 0-1.27.46-2.31 1.2-3.13-.12-.29-.52-1.47.12-3.08 0 0 .98-.31 3.2 1.2a11 11 0 0 1 5.84 0c2.22-1.51 3.19-1.2 3.19-1.2.65 1.61.25 2.79.12 3.08.75.82 1.2 1.86 1.2 3.13 0 4.47-2.72 5.45-5.31 5.74.42.36.79 1.07.79 2.16v3.14c0 .31.2.66.8.55A11.5 11.5 0 0 0 12 .7Z" />
              </svg>
              <span>{t('Star on GitHub', 'Étoiler sur GitHub')}</span>
            </a>
            <button
              className="lang plain"
              aria-label="English / Français"
              data-tip="English / Français"
              onClick={toggle}
            >
              <Globe />
              {fr ? 'FR' : 'EN'}
            </button>
            <i className="divider" />
            <button
              className="provider connect"
              data-tip={AI}
              aria-haspopup="dialog"
              aria-label={
                t('Image model', 'Modèle d’image') + ' · ' + (connected ? modelName(provider, list) : AI)
              }
              disabled={quick.loading}
              onClick={() => connect()}
            >
              <b>{t('AI', 'IA')}</b>
              {connected ? (
                <>
                  <ProviderMark id={provider} />
                  <span>{modelName(provider, list)}</span>
                </>
              ) : (
                <>
                  <Plug />
                  <span>{AI}</span>
                </>
              )}
              <ChevronDown />
            </button>
            <div className="bar row">
              <button
                className="upload"
                aria-label={headings.importPhoto}
                data-tip={headings.importPhoto}
                aria-haspopup="dialog"
                onClick={source.show}
              >
                <Plus />
                <span>{headings.importPhoto}</span>
              </button>
              <button
                className="save"
                aria-busy={saved !== null && saved !== p}
                aria-label={t('Save', 'Enregistrer')}
                data-tip={t('Save', 'Enregistrer')}
                onClick={() => {
                  keep(p).then(() => open('garage'))
                }}
              >
                {saved === null || saved === p ? <Save /> : <LoaderCircle className="saving" />}
                <span>{t('Save', 'Enregistrer')}</span>
              </button>
              <button
                className="primary export"
                aria-label={t('Export', 'Exporter')}
                data-tip={t('Export', 'Exporter')}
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
          <aside inert={rendering}>
            {tools.map(({ name, icon: Icon }, offset) => {
              const i = interior ? 19 + offset : offset
              return (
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
              )
            })}
            <button
              className="helpButton"
              data-tip={t('How it works', 'Guide')}
              onClick={() => open('help')}
            >
              <CircleHelp />
              <span>{t('Help', 'Aide')}</span>
            </button>
          </aside>
          <section className="center">
            <Canvas
              notify={notify}
              photoType={
                !job &&
                !src.startsWith('/') && (
                  <PhotoType
                    navigation
                    t={t}
                    interior={interior}
                    disabled={quick.loading || loading || busy}
                    change={changeType}
                  />
                )
              }
              saving={autosaving}
              stopAuto={() => (job ? job.cancel() : rendering ? ctrl.current?.abort() : autoMode(false))}
              comparison={!job && explicit ? comparison : undefined}
              key={p.id}
              viewIndex={p.activeView ?? 0}
              viewControl={
                !job && (
                  <ViewControl
                    p={p}
                    t={t}
                    disabled={quick.loading}
                    open={() => openViews()}
                    move={(idx) => go(withViews(p, viewsOf(p), idx))}
                  />
                )
              }
              locked={rendering}
              quick={
                job
                  ? {
                      auto: false,
                      loading: true,
                      label: job.label,
                      image: undefined,
                      previous: undefined,
                    }
                  : rendering
                    ? { ...quick, loading: true, partial }
                    : quick
              }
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
                    aria-label={t('Undo', 'Annuler')}
                    data-tip={t('Undo', 'Annuler')}
                    disabled={!p.index}
                    onClick={() => choose(p.index - 1)}
                  >
                    <Undo2 />
                  </button>
                  <button
                    className="plain square"
                    aria-label={t('Redo', 'Rétablir')}
                    data-tip={t('Redo', 'Rétablir')}
                    disabled={p.index + 1 >= p.versions.length}
                    onClick={() => choose(p.index + 1)}
                  >
                    <Redo2 />
                  </button>
                </div>
              }
              t={t}
              src={job?.src ?? src}
              base={base}
              pending={job ? 0 : count}
              demo={!job && src.startsWith('/')}
              areaControl={area.available || area.manual ? protection(false) : null}
              recover={
                redacted && !quick.loading && !quick.image && !busy
                  ? () => {
                      quick.stop()
                      const parent = switchVersion(p, redactionBase)
                      setP({
                        ...parent,
                        draft: parent.draft ?? { ...snapshot(draft), lines: [], unrestricted: true },
                      })
                      setPaint(true)
                    }
                  : undefined
              }
              automaticZone={area.automatic}
              lines={lines}
              setLines={(lines) => update({ lines, unrestricted: !lines.length })}
              paint={!job && paint}
              setPaint={(v) => (v ? changeArea('edit') : setPaint(false))}
              hide={async () => {
                if (hasSelection(lines)) {
                  try {
                    setLoading(true)
                    previewRedaction(await redact(src, lines))
                    open('redact')
                  } catch {
                    notify(t('Could not preview the copy.', 'Aperçu de la copie indisponible.'))
                  } finally {
                    setLoading(false)
                  }
                } else notify(t('Brush an area first.', 'Peignez d’abord une zone.'))
              }}
            />
            <div className="history" inert={rendering}>
              <div className="row historyHead">
                <button
                  className="versionsButton"
                  aria-haspopup="dialog"
                  onClick={() => open('versionInfo')}
                >
                  Versions{' '}
                  <span>
                    {p.index + 1}/{p.versions.length}
                  </span>
                  <ChevronDown />
                </button>
                <div className="grow" />
                {!!versionActions(p.index).rebuild && (
                  <button
                    className="plain rebuildAction"
                    disabled={quick.loading}
                    data-tip={t(
                      'Copy saved settings onto the original photo',
                      'Copier les réglages sur la photo originale',
                    )}
                    aria-label={t('Rebuild from original', 'Repartir de l’original')}
                    onClick={versionActions(p.index).rebuild}
                  >
                    <RotateCcw />
                    {t('Rebuild from original', 'Repartir de l’original')}
                  </button>
                )}
                <button
                  className="plain"
                  aria-label={t('Compare versions', 'Comparer les versions')}
                  disabled={quick.loading || (!liveResult && p.versions.length < 2)}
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
                    aria-label={t('Delete version', 'Supprimer la version')}
                    data-tip={t('Delete version', 'Supprimer la version')}
                    onClick={versionActions(p.index).remove}
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
              <div className="strip">
                {versionTile(p.versions[0], 0)}
                <div className="versionRail" ref={rail}>
                  {p.versions.slice(1).map((v, i) => versionTile(v, i + 1))}
                  {p.versions.map((_, i) => {
                    const image = i === p.index ? shot : p.drafts?.[i]?.result?.image
                    if (!image) return null
                    const active = i === p.index && !viewingBase
                    return (
                      <button
                        key={i}
                        className={'draftTile' + (active ? ' chosen' : '')}
                        aria-pressed={active}
                        disabled={quick.loading}
                        data-tip={t(
                          'Draft saved on this device',
                          'Brouillon enregistré sur cet appareil',
                        )}
                        onClick={() => {
                          choose(i)
                          inspectBase(undefined)
                        }}
                      >
                        <img src={image} alt="" />
                        {active && (
                          <i>
                            <Check />
                          </i>
                        )}
                        <span>{t('Draft', 'Brouillon')}</span>
                      </button>
                    )
                  })}
                  <NewVersion
                    t={t}
                    locked={loading || quick.loading || p.versions.length >= 100}
                    original={!p.index}
                    start={startVersion}
                    rebuild={versionActions(p.index).rebuild}
                  />
                </div>
              </div>
            </div>
          </section>
          <section className="inspector" inert={rendering}>
            <div className="row heading">
              <h2>{tool.heading}</h2>
              <button
                className="plain"
                aria-label={t('Reset settings', 'Réinitialiser')}
                data-tip={t('Reset settings', 'Réinitialiser')}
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
              {interior ? (
                <CabinForm
                  pause={setPicking}
                  t={t}
                  cat={cat}
                  values={effective}
                  set={setExtra}
                  remove={remove}
                />
              ) : (
                <>
                  {[1, 2, 3, 7].includes(cat) && (
                    <div className="browseRow">
                      <button
                        className="grow"
                        onClick={() =>
                          browse('catalog', cat === 1 ? 13 : cat === 2 ? 1 : cat === 3 ? 2 : 0)
                        }
                      >
                        <BookOpen />
                        {t('Browse catalog', 'Catalogue')}
                        <ChevronRight />
                      </button>
                      <button
                        aria-label={t('Import link', 'Importer le lien')}
                        data-tip={t('Import link', 'Importer le lien')}
                        onClick={() => browse('import')}
                      >
                        <Link2 />
                        {cat === 7 ? t('Import', 'Importer') : null}
                      </button>
                    </div>
                  )}
                  {savedParts.length > 0 && (
                    <div className="partsList installedParts">
                      <small>{t('On this version', 'Sur cette version')}</small>
                      {savedParts.map((part, i) => (
                        <button key={i} onClick={() => open('versionInfo')}>
                          {part.image ? (
                            <img src={part.image} alt="" />
                          ) : part.product?.color ? (
                            <i className="refColor" style={{ background: part.product.color }} />
                          ) : (
                            <Box />
                          )}
                          <div className="refLabel">
                            <b>{partName(part, t)}</b>
                            <small>
                              {[
                                part.product && targets(t)[part.target],
                                part.product?.finish,
                                part.product?.diameter && part.product.diameter + '″',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </small>
                          </div>
                          <ChevronRight />
                        </button>
                      ))}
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
                            {cat === 2 ? (
                              <Wheel index={i} />
                            ) : cat >= 3 && cat <= 5 ? (
                              <PartIcon category={cat} index={i} />
                            ) : (
                              <tool.icon />
                            )}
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
                            data-tip={names[i]}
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
                      <ColorField
                        t={t}
                        label={t('Custom color', 'Couleur personnalisée')}
                        name={colorName}
                        value={hex}
                        apply={swatch}
                        pause={setPicking}
                      />
                    </div>
                  )}
                  {cat === 0 && (
                    <div>
                      <div className="row field">
                        <b>{t('Finish', 'Finition')}</b>
                        <button
                          className="plain more"
                          onClick={() => setMore(!more)}
                          aria-expanded={more}
                        >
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
                        const value = effective[k]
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
                              <ColorField
                                t={t}
                                label={field.name + t(' color', ' · couleur')}
                                value={value?.hex}
                                fallback="#202020"
                                pause={setPicking}
                                apply={(hex) => setExtra(k, { option: value?.option ?? 0, hex })}
                              />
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
                                {[
                                  part.product.finish,
                                  part.product.diameter && part.product.diameter + '″',
                                ]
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
                            aria-label={t('Remove photo', 'Retirer la photo')}
                            data-tip={t('Remove photo', 'Retirer la photo')}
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
                </>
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
              {(current.recipe || Object.keys(applied).length > 0) && (
                <button className="appliedSummary" onClick={() => open('versionInfo')}>
                  <ListChecks />
                  {t('On this version', 'Sur cette version')}
                  <span>{current.name}</span>
                  <ChevronRight />
                </button>
              )}
              {(!current.recipe || !!count) && (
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
              )}
              <div aria-live="polite" aria-atomic="true" className="chips">
                {!count && !current.recipe && (
                  <p>
                    {t(
                      'Choose a setting to start a new version.',
                      'Choisissez un réglage pour créer une version.',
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
                        data-tip={section.heading + ' · ' + description}
                      >
                        {hex ? <i style={{ background: hex }} /> : <section.icon />}
                        <span>{section.name}</span>
                        <b>{description}</b>
                      </button>
                      <button
                        className="plain square"
                        aria-label={t('Remove ', 'Retirer ') + section.name}
                        data-tip={t('Remove ', 'Retirer ') + section.name}
                        onClick={() => remove(index)}
                      >
                        <X />
                      </button>
                    </div>
                  )
                })}
              </div>
              {count > 0 && area.failed && (
                <p className="statusLine" role="status">
                  {t('Detection paused. Review the photo.', 'Détection interrompue. Vérifiez la photo.')}
                </p>
              )}
            </section>
            <div className="generate">
              <div className="autoRow statusLine">
                <button
                  role="switch"
                  aria-checked={automatic}
                  onClick={() => autoMode(!automatic)}
                  className="plain autoToggle"
                  data-tip={t(
                    'Render after a pause in editing',
                    'Générer après une pause dans les modifications',
                  )}
                >
                  <i />
                  Auto
                </button>
                {matchingViews.length > 0 && quick.image ? (
                  <button
                    className="plain saveAndSync"
                    onClick={() => {
                      keepPreview()
                      openViews('sync')
                    }}
                  >
                    <Layers />
                    {t('Save & apply to views…', 'Enregistrer et appliquer aux vues…')}
                  </button>
                ) : (
                  <span>
                    {syncMode
                      ? t('Choose views before rendering', 'Choix des vues avant le rendu')
                      : !connected
                        ? t('Connect AI to render', 'Connectez une IA')
                        : automatic
                          ? p.others?.length
                            ? t('This view only · Credits may apply', 'Vue active · Crédits possibles')
                            : t('Edits can cost credits', 'Chaque rendu peut coûter des crédits')
                          : t('1 render · Credits may apply', '1 rendu · Crédits possibles')}
                  </span>
                )}
                {count > 0 && connected && !quick.image && (
                  <button
                    className="plain inspectRender"
                    onClick={() => review()}
                    disabled={quick.loading || area.pending}
                    aria-label={t('Review changes', 'Vérifier les choix')}
                    data-tip={t('Review changes', 'Vérifier les choix')}
                  >
                    <ListChecks />
                  </button>
                )}
              </div>
              {syncMode ? (
                <button
                  className="primary wide syncShortcut"
                  disabled={busy || loading || quick.loading}
                  onClick={() => openViews(syncMode)}
                >
                  <Layers />
                  {syncMode === 'sync'
                    ? t('Apply to other views', 'Appliquer aux autres vues')
                    : t('Use a look from another view', 'Reprendre le style d’une vue')}
                </button>
              ) : (
                <button
                  className="primary wide"
                  disabled={
                    !count ||
                    !ready ||
                    loading ||
                    quick.loading ||
                    rendering ||
                    area.pending ||
                    preparing
                  }
                  onClick={renderSelection}
                >
                  <Aperture />
                  {viewingBase
                    ? t('Back to render', 'Retour au rendu')
                    : area.pending
                      ? t('Finding the car…', 'Repérage de la voiture…')
                      : quick.image
                        ? t('Save version', 'Enregistrer la version')
                        : quick.loading || rendering
                          ? t('Rendering…', 'Rendu en cours…')
                          : preparing
                            ? t('Preparing…', 'Préparation…')
                            : directRender
                              ? t('Render now', 'Générer maintenant')
                              : t('Review changes', 'Vérifier les choix')}
                </button>
              )}
            </div>
          </section>
        </div>
      </main>

      <StageJobs.Provider value={stage}>
        {createPortal(
          <>
            {' '}
            {(dialog === 'views' || (dialog === 'ai' && returnDialog === 'views')) && (
              <div hidden={dialog !== 'views'}>
                <ViewStudio
                  active={dialog === 'views'}
                  prepare={connected ? () => void batch.start(p) : undefined}
                  saveRender={quick.image ? keepPreview : undefined}
                  {...{ p, t, provider, busy, wait, go }}
                  model={choice}
                  start={viewMode}
                  update={(v) => {
                    setP(v)
                    setComparison(undefined)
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
                    go(switchVersion(p, p.versions.indexOf(v)))
                    setComparison(undefined)
                  }}
                  connect={() => {
                    resume('styling')
                    open('ai')
                  }}
                />
              </div>
            )}
            {(dialog === 'scene' || (dialog === 'ai' && returnDialog === 'scene')) && (
              <div hidden={dialog !== 'scene'}>
                <Scene
                  interior={interior}
                  parent={sourceVersion?.image}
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
                    quick.stop()
                    setP(
                      switchVersion(
                        {
                          ...p,
                          versions: [
                            ...p.versions,
                            { image, name, prompt, timing, sourceIndex: p.index, sceneId },
                          ],
                          updated: Date.now(),
                        },
                        p.versions.length,
                      ),
                    )
                    setComparison(undefined)
                    open('')
                  }}
                />
              </div>
            )}
          </>,
          panel,
        )}
      </StageJobs.Provider>
      <Dialog.Root
        open={!!dialog && !job}
        onOpenChange={(v) => {
          if (!v && !busy && !loading) {
            if (dialog === 'importPhoto' && source.profile) source.back()
            else open(dialog === 'ai' ? returnDialog : '')
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="shade" />
          <Dialog.Content
            onEscapeKeyDown={(e) => {
              if (document.querySelector('[role=listbox],[role=menu]')) e.preventDefault()
            }}
            aria-describedby={undefined}
            className={
              'modal ' + dialog + (dialog === 'importPhoto' && source.profile ? ' profileStep' : '')
            }
          >
            <div className="heading row">
              <Dialog.Title>
                {dialog === 'importPhoto' && source.profile
                  ? t('Vehicle details', 'Fiche du véhicule')
                  : headings[dialog]}
              </Dialog.Title>
              <Dialog.Close
                className="plain square"
                aria-label={t('Close', 'Fermer')}
                data-tip={t('Close', 'Fermer')}
                disabled={busy}
              >
                <X />
              </Dialog.Close>
            </div>
            <div style={{ display: 'contents' }} ref={mountPanel} />
            {dialog === 'redact' && (
              <>
                <img src={redaction} className="banner" alt={t('Redacted copy', 'Copie masquée')} />
                <p>
                  {t(
                    'The black area will cover these details in a new copy. To edit this area with AI, go back and choose Done.',
                    'La zone noire cachera ces détails sur une copie. Pour modifier cette zone avec l’IA, revenez à la sélection puis choisissez Terminer.',
                  )}
                </p>
                <div className="row gap-2">
                  <button onClick={() => open('')}>
                    {t('Back to selection', 'Retour à la sélection')}
                  </button>
                  <button
                    className="primary grow"
                    disabled={p.versions.length >= 100}
                    onClick={() => {
                      quick.stop()
                      const copy = {
                        image: redaction,
                        name: t('Redacted', 'Masqué'),
                        redacted: true,
                        sourceIndex: p.index,
                      }
                      const next = switchVersion(
                        { ...p, versions: [...p.versions, copy] },
                        p.versions.length,
                      )
                      setP({ ...next, draft: { ...snapshot(draft), lines: [] }, updated: Date.now() })
                      setPaint(false)
                      open('')
                      previewRedaction('')
                    }}
                  >
                    {t('Create private copy', 'Créer une copie masquée')}
                  </button>
                </div>
              </>
            )}
            {dialog === 'changeArea' && (
              <>
                {quick.image && <img className="banner" alt="" src={quick.image} />}
                <p>
                  {quick.image
                    ? t(
                        'Changing the edit area returns to the base photo with your settings. Save this render in Versions to keep it.',
                        'Le changement de zone reprend la photo de départ avec vos réglages. Enregistrez ce rendu dans Versions pour le garder.',
                      )
                    : t(
                        'Changing modes removes the brush strokes. Your other settings stay the same.',
                        'Le changement de mode efface les coups de pinceau. Les autres réglages restent identiques.',
                      )}
                </p>
                {quick.image && (
                  <button className="primary wide" onClick={() => applyArea(pendingArea, true)}>
                    <Save />
                    {t('Save version & continue', 'Enregistrer la version et continuer')}
                  </button>
                )}
                <div className="row gap-2">
                  <button className="grow" onClick={() => open('')}>
                    {t('Cancel', 'Annuler')}
                  </button>
                  <button className="grow" onClick={() => applyArea(pendingArea)}>
                    {quick.image
                      ? t('Continue without saving', 'Continuer sans enregistrer')
                      : t('Clear area', 'Effacer la zone')}
                  </button>
                </div>
              </>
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
            {(dialog === 'importPhoto' || (dialog === 'ai' && returnDialog === 'importPhoto')) && (
              <div hidden={dialog !== 'importPhoto'}>
                <PhotoImport
                  modelProvider={provider}
                  t={t}
                  source={source}
                  connected={connected}
                  connect={() => {
                    resume('importPhoto')
                    open('ai')
                  }}
                  provider={AI}
                />
              </div>
            )}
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
                        } else review(true)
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
            {dialog === 'versionInfo' && (
              <VersionInfo
                p={p}
                t={t}
                actions={versionActions(p.index)}
                select={(i) => {
                  choose(i)
                  open('')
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
                    'With a model connected, Auto renders edits after a pause. Turn off Auto to review each request before sending. Use Black out in Edit area to hide a plate first.',
                    'Avec un modèle connecté, Auto lance le rendu après une pause. Désactivez Auto pour vérifier chaque envoi. Utilisez Occulter dans Zone à modifier pour masquer une plaque au préalable.',
                  )}
                </p>
                <p>
                  {t(
                    'AI render uses your chosen model at full quality. Auto render sends another request after you pause. Each image may cost credits. Save the result without another generation.',
                    'Rendu IA utilise votre modèle en qualité finale. En mode auto, une pause dans vos réglages déclenche un nouvel envoi. Chaque image peut coûter des crédits. Enregistrez le résultat sans nouvelle génération.',
                  )}
                </p>
                <p>
                  {t(
                    'Generate with your provider, compare versions and export. Projects stay in this browser. Download a project file to keep a backup. AI renders cannot confirm real part fitment.',
                    'Générez avec votre fournisseur, comparez et exportez. Les projets restent dans ce navigateur. Téléchargez une sauvegarde. Les rendus ne garantissent pas la compatibilité des pièces.',
                  )}
                </p>
                <button className="primary" onClick={source.show}>
                  <Plus />
                  {headings.importPhoto}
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
                    {headings.importPhoto}
                  </button>
                </div>
                <div className="demoExamples">
                  <b>{t('Try a demo · No key needed', 'Essayer sans clé IA')}</b>
                  <button onClick={() => tryDemo('m4')}>
                    <img alt="" src="/demo/three-quarter-after.jpg" />
                    BMW M4
                  </button>
                  <button onClick={() => tryDemo('911')}>
                    <img alt="" src="/gt3.webp" />
                    911 GT3
                  </button>
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href={github + '/blob/main/docs/assets.md#bmw-m4-competition'}
                  >
                    BMW · Damian B Oh · {t('AI edits', 'Rendus IA')} · CC BY-SA 4.0 ↗
                  </a>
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
                          aria-label={t('Favorite', 'Favori')}
                          data-tip={t('Favorite', 'Favori')}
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
                          aria-label={t('Duplicate', 'Dupliquer')}
                          data-tip={t('Duplicate', 'Dupliquer')}
                          onClick={() => duplicate(v)}
                        >
                          <Copy />
                        </button>
                        <button
                          className="plain square"
                          aria-label={t('Delete', 'Supprimer')}
                          data-tip={t('Delete', 'Supprimer')}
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
                    'Choose a reference to open the comparison.',
                    'Choisissez une référence pour ouvrir le comparatif.',
                  )}
                </p>
                <div className="cars">
                  {[
                    baseIndex,
                    liveResult ? -1 : p.index,
                    ...p.versions
                      .map((_, i) => i)
                      .filter((i) => i !== baseIndex && (liveResult || i !== p.index)),
                  ].map((i) => {
                    const v =
                      i === -1
                        ? { image: quick.image!, name: t('AI render', 'Rendu IA') }
                        : p.versions[i]
                    const active = liveResult ? i === -1 : i === p.index
                    const selected = i === baseIndex
                    return (
                      <button
                        className={'car ' + (selected ? 'sel' : '')}
                        key={i}
                        aria-pressed={selected}
                        disabled={active}
                        onClick={() => {
                          setPaint(false)
                          setComparison({ version: current, index: i, live: liveResult })
                          open('')
                        }}
                      >
                        <img src={v.image} alt="" loading="lazy" />
                        {selected && (
                          <b className="compareBadge">
                            <Check />
                            {t('Reference', 'Référence')}
                          </b>
                        )}
                        {active && (
                          <b className="compareBadge">{t('Current version', 'Version active')}</b>
                        )}
                        <span>{v.name}</span>
                      </button>
                    )
                  })}
                </div>
              </>
            )}
            {dialog === 'export' && (
              <ExportPanel
                t={t}
                notify={notify}
                project={
                  quick.image ? withResult(quick.image, summary, brief(working), quick.timing) : p
                }
                base={base}
                pending={!!count && !quick.image}
                showroom={p.others?.length ? () => openViews('show') : undefined}
              />
            )}
            {dialog === 'review' && (
              <>
                {busy ? (
                  <RenderProgress
                    t={t}
                    src={src}
                    provider={assistant ? 'claude' : provider}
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
                    {interior && !assistant && !area.manual && (
                      <small>
                        {t(
                          'Interior · AI targets visible surfaces. Unselected details can still vary.',
                          'Habitacle · L’IA cible les surfaces visibles. Certains détails peuvent varier.',
                        )}
                      </small>
                    )}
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
                          go({ ...switchVersion(p, 0), draft: { ...build, lines: [] } })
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
                      <small>
                        {t(
                          'Sends only the images above and this prompt to',
                          'Envoi des images ci-dessus et de la consigne à',
                        )}{' '}
                        <ProviderMark id={assistant ? 'claude' : provider} />
                        {providers[assistant ? 'claude' : provider]} ·{' '}
                        {modelName(assistant ? 'claude' : provider, list)}{' '}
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
                    {connected && !assistant && (
                      <small className="rateNote">
                        {priceNote(provider, models[provider], t, rate)}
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
                    {autoEligible && !area.failed && !area.pending && (
                      <>
                        <label className="autoPreview">
                          <input
                            type="checkbox"
                            checked={automatic}
                            onChange={(e) => {
                              setAutomatic(e.target.checked)
                              localStorage.setItem('autoPreview', e.target.checked ? 'on' : 'off')
                            }}
                          />
                          {t('Auto render after each change', 'Rendu auto après chaque modification')}
                        </label>
                        {automatic && (
                          <small>
                            {t(
                              'Each update can cost credits. Stop at any time on the photo.',
                              'Chaque mise à jour peut coûter des crédits. Arrêtez à tout moment sur la photo.',
                            )}
                          </small>
                        )}
                      </>
                    )}
                    <button
                      disabled={
                        area.pending ||
                        area.failed ||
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
                      onClick={() => void run(prompt, assistant)}
                    >
                      <ArrowRight />
                      {!hasKey(assistant ? 'claude' : provider)
                        ? t('Connect AI', 'Connecter une IA')
                        : assistant
                          ? t('Refine prompt', 'Améliorer la consigne')
                          : autoEligible && automatic
                            ? t('Start auto render', 'Démarrer les rendus auto')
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
