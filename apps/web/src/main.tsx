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
  Brush,
  Share2,
  FolderOpen,
  ImagePlus,
  Trash2,
  Copy,
  Heart,
  CircleHelp,
  Aperture,
  ArrowRight,
  Save,
  SlidersHorizontal,
  Warehouse,
  Pipette,
  LoaderCircle,
  X,
  Globe,
  Columns2,
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/manrope/index.css'

import './styles.css'
import { projects, archive, restore, uid, demo, useLang, type Project } from './storage'
import { Wheel } from './Automotive'
import { Canvas } from './Canvas'
import { Connections } from './Connections'
import { brief, categories, colors, names } from './options'
import { local, save, readPhoto, exported, composite, type Stroke, picture } from './images'
import {
  models,
  generate,
  estimate,
  keys,
  providers,
  callback,
  catalog,
  type Provider,
  type Choice,
} from './ai'

const github = 'https://github.com/elreco/opencarmods'
function App() {
  const { fr, toggle } = useLang(),
    t = (en: string, frText: string) => (fr ? frText : en)
  const [p, setP] = useState<Project>(demo),
    [ready, loaded] = useState(false),
    [items, setItems] = useState<Project[]>([])
  const [more, setMore] = useState(false)
  const [dialog, open] = useState(''),
    [msg, show] = useState(''),
    timer = useRef<number>(0)
  function notify(text: string) {
    show(text)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => show(''), 4200)
  }
  const [cat, tab] = useState(0),
    [option, opt] = useState(0),
    [hex, color] = useState(colors[5]),
    [amount, setAmount] = useState(20),
    [camber, setCamber] = useState(0),
    [note, setNote] = useState(''),
    [refs, attach] = useState<string[]>([]),
    [list, setList] = useState<Choice[]>([])
  const [lines, setLines] = useState<Stroke[]>([]),
    [paint, setPaint] = useState(false),
    [preview, setPreview] = useState(''),
    [dirty, change] = useState(false)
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
    file = useRef<HTMLInputElement>(null),
    parts = useRef<HTMLInputElement>(null),
    edited = useRef<HTMLInputElement>(null)
  const current = p.versions[p.index],
    src = current.image,
    base = p.versions[baseIndex]?.image || p.versions[0].image
  const all = categories(t),
    tool = all[cat],
    colorName = names[colors.indexOf(hex)] || hex
  const summary = cat === 0 ? colorName : tool.options[option] || tool.heading
  const choice = list.find((m) => m.id === models.openrouter)
  const text = brief(cat, option, hex, amount, camber, note, refs.length)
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
    } catch {
      notify(
        t(
          'Storage full or unavailable. Export your project.',
          'Stockage indisponible. Exportez votre projet.',
        ),
      )
    }
  }
  function reset(i = cat) {
    setMore(false)
    tab(i)
    opt(0)
    setAmount(i === 4 ? 30 : 20)
    setCamber(0)
    setNote('')
    color(colors[5])
    attach([])
    clear()
  }
  function clear() {
    change(false)
    setPreview('')
    setPaint(false)
    setLines([])
  }
  function go(project: Project) {
    reset(0)
    baseSelect(0)
    setP(project)
    open('')
  }
  function choose(index: number) {
    clear()
    setP({ ...p, index })
    if (index === baseIndex) baseSelect(0)
  }
  function add(image: string, name: string, instruction?: string) {
    if (p.versions.length >= 100) {
      notify(t('Project full. Start a new project.', 'Projet plein. Créez un projet.'))
      return
    }
    setP({
      ...p,
      index: p.versions.length,
      versions: [...p.versions, { image, name, prompt: instruction }],
      updated: Date.now(),
    })
    clear()
    open('')
  }
  useEffect(() => {
    document.documentElement.lang = fr ? 'fr' : 'en'
  }, [fr])
  useEffect(() => {
    projects
      .get(localStorage.getItem('current') || 'demo')
      .then((v) => {
        if (v) setP(v)
      })
      .catch(() => notify('IndexedDB unavailable'))
      .finally(() => loaded(true))
    callback()
      .then((ok) => {
        if (ok) {
          notify('OpenRouter ✓')
          catalog()
            .then(setList)
            .catch(() => {})
        }
      })
      .catch(() => notify('OpenRouter OAuth error'))
  }, [])
  useEffect(() => {
    if (ready) void keep(p)
  }, [p, ready])
  useEffect(() => {
    if (dialog === 'garage') void refresh()
  }, [dialog])
  async function refresh() {
    setItems(
      (await projects.orderBy('updated').reverse().toArray()).sort((a, b) => +b.favorite - +a.favorite),
    )
  }
  useEffect(() => {
    if (!dirty || cat !== 0 || paint || (!lines.length && src !== '/gt3.webp')) {
      setPreview('')
      return
    }
    let active = true
    const id = setTimeout(() => {
      local(src, lines, hex, option)
        .then((v) => {
          if (active) setPreview(v)
        })
        .catch(error)
    }, 65)
    return () => {
      active = false
      clearTimeout(id)
    }
  }, [dirty, src, hex, option, lines, cat, paint])
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (dialog || busy || paint || ['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName))
        return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        choose(Math.max(0, Math.min(p.versions.length - 1, p.index + (e.shiftKey ? 1 : -1))))
      }
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })
  async function upload(f?: File) {
    if (!f || busy || !ready) return
    try {
      if (f.name.endsWith('.opencarmods')) {
        const v = await restore(f)
        for (const i of v.versions) await picture(i.image)
        go(v)
      } else
        go({
          ...demo(),
          id: uid(),
          title: f.name.replace(/\.[^.]*$/, '').slice(0, 100) || 'My car',
          versions: [{ image: await readPhoto(f), name: 'Original' }],
          index: 0,
        })
    } catch {
      error()
    }
  }
  function duplicate(v: Project) {
    go({ ...v, id: uid(), title: v.title.slice(0, 110) + t(' copy', ' copie'), updated: Date.now() })
  }
  async function download(share = false) {
    try {
      const blob = await exported(preview || src, pair ? base : undefined, 'image/' + format)
      const name = 'opencarmods-' + Date.now() + '.' + format
      const file = new File([blob], name, { type: blob.type })
      if (share && navigator.canShare?.({ files: [file] }))
        await navigator.share({ files: [file], title: p.title })
      else save(blob, name)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') notify(t('Export failed', 'Export impossible'))
    }
  }
  function review(isAssistant = false) {
    if (cat === 8 && !note.trim()) {
      notify(t('Describe your changes first.', 'Décrivez les modifications.'))
      return
    }

    if (cat === 7 && !refs.length) {
      notify(t('Add a part photo first.', 'Ajoutez une photo de la pièce.'))
      parts.current?.click()
      return
    }
    assist(isAssistant)
    setPrompt(text)
    open('review')
  }
  async function run() {
    const id = assistant ? 'claude' : provider
    if (!keys[id]) {
      open('ai')
      return
    }
    const abort = new AbortController()
    ctrl.current = abort
    wait(true)
    try {
      const result = await generate(
        id,
        [src, ...refs],
        prompt,
        AbortSignal.any([abort.signal, AbortSignal.timeout(310000)]),
        choice,
      )
      if (assistant) {
        setPrompt(result.prompt)
        assist(false)
        return
      }
      const image = await composite(src, result.image, lines)
      if (!abort.signal.aborted) add(image, summary, prompt)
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
      wait(false)
    }
  }
  const headings: Record<string, string> = {
    ai: t('AI connections', 'Connexions IA'),
    garage: t('My garage', 'Mon garage'),
    export: t('Export & share', 'Exporter et partager'),
    review: assistant
      ? t('Review with Claude', 'Analyser avec Claude')
      : t('Generate preview', 'Générer un aperçu'),
    name: t('Project settings', 'Réglages du projet'),
    compare: t('Compare versions', 'Comparer les versions'),
    help: t('Welcome to OpenCarMods', 'Bienvenue sur OpenCarMods'),
  }
  const AI = keys[provider] ? providers[provider] : t('Connect AI', 'Connecter une IA')

  const picker = (i: number) => {
    opt(i)
    change(true)
  }
  const swatch = (v: string) => {
    color(v.toUpperCase())
    change(true)
  }
  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        if (!dialog) upload(e.dataTransfer.files[0])
      }}
    >
      <input
        hidden
        ref={file}
        type="file"
        accept="image/jpeg,image/webp,image/png,image/avif,.opencarmods"
        onChange={(e) => {
          upload(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <input
        hidden
        ref={parts}
        type="file"
        multiple
        accept="image/*"
        onChange={async (e) => {
          try {
            const files = Array.from(e.target.files || []).slice(0, 3 - refs.length)
            e.target.value = ''
            attach([...refs, ...(await Promise.all(files.map((f) => readPhoto(f, 1024))))])
          } catch {
            error()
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
          if (f)
            try {
              add(await composite(src, await readPhoto(f), lines), summary, prompt)
            } catch {
              error()
            }
        }}
      />
      <header>
        <div className="top">
          <button className="brand" onClick={() => open('help')}>
            <img src="/mark.svg" alt="" />
            <span>
              OpenCar<b>Mods</b>
            </span>
          </button>
          <nav className="row">
            <button className="active" onClick={() => open('')}>
              <SlidersHorizontal />
              Studio
            </button>
            <button onClick={() => open('garage')}>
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
              <button
                className="upload"
                title={t('Upload photo', 'Importer')}
                onClick={() => file.current?.click()}
              >
                <ImagePlus />
                <span>{t('Upload photo', 'Importer')}</span>
              </button>
              <button
                className="save"
                title={t('Save', 'Enregistrer')}
                onClick={() => {
                  if (preview) add(preview, summary, text)
                  else keep(p).then(() => open('garage'))
                }}
              >
                <Save />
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
      <main aria-busy={!ready} inert={!ready}>
        <div className="work">
          <aside>
            {all.map(({ name, icon: Icon }, i) => (
              <button
                key={i}
                className={cat === i ? 'sel' : ''}
                aria-pressed={cat === i}
                onClick={() => {
                  if (cat !== i) {
                    setMore(false)
                    tab(i)
                    opt(0)
                    setAmount(i === 4 ? 30 : 20)
                    setPreview('')
                    change(false)
                    setNote('')
                  }
                }}
              >
                <Icon />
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
              key={p.id}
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
                    disabled={!p.index && !preview}
                    onClick={() => (preview ? clear() : choose(p.index - 1))}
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
              src={preview || src}
              base={preview ? src : base}
              demo={src.startsWith('/')}
              lines={lines}
              setLines={(l) => {
                setLines(l)
                if (l.length) change(true)
              }}
              paint={paint}
              setPaint={setPaint}
              hide={async () => {
                if (lines.length)
                  add(await local(src, lines, '#000000', 0, true), t('Redacted', 'Masqué'))
              }}
              preview={!!preview}
              discard={clear}
              commit={() => add(preview, summary, text)}
            />
            <div className="history">
              <div className="row historyHead">
                <h3>Versions</h3>
                <span>{String(p.versions.length).padStart(2, '0')}</span>
                <div className="grow" />
                <button
                  className="plain"
                  aria-label={t('Compare versions', 'Comparer les versions')}
                  disabled={p.versions.length < 2}
                  onClick={() => open('compare')}
                >
                  <Columns2 />
                  {t('Compare versions', 'Comparer les versions')}
                </button>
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
                  <button
                    key={i}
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
                ))}
                <button
                  className="add"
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
                onClick={() => reset()}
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
              {cat !== 0 && tool.options.length > 0 && (
                <div className="options">
                  {tool.options.map((o, i) => (
                    <button key={i} onClick={() => picker(i)} className={i === option ? 'sel' : ''}>
                      <span className={'sample sample' + cat + ' v' + i}>
                        {cat === 2 ? <Wheel index={i} /> : <tool.icon />}
                      </span>
                      {o}
                    </button>
                  ))}
                </div>
              )}
              {[0, 1, 2, 5, 6].includes(cat) && (
                <div>
                  <div className="row field">
                    <b>{t('Color palette', 'Nuancier')}</b>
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
                      style={{ backgroundColor: hex }}
                    >
                      <input
                        type="color"
                        aria-label="Color"
                        value={hex}
                        onChange={(e) => swatch(e.target.value)}
                      />
                    </label>
                    <span>{colorName}</span>
                    <input
                      key={hex}
                      aria-label="HEX"
                      maxLength={7}
                      defaultValue={hex}
                      onBlur={(e) => {
                        let v = e.target.value.replace('#', '')
                        if (/^[a-f0-9]{6}$/i.test(v)) swatch('#' + v)
                        else e.target.value = hex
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
                  {amount}
                  {cat === 2 ? '″' : ' mm'}
                  <input
                    type="range"
                    min={cat === 2 ? 14 : 0}
                    max={cat === 2 ? 24 : 130}
                    value={amount}
                    onChange={(e) => setAmount(+e.target.value)}
                  />
                </label>
              )}
              {cat === 4 && (
                <label>
                  {t('Camber', 'Carrossage')} · {camber}°
                  <input
                    type="range"
                    min="-15"
                    max="5"
                    value={camber}
                    onChange={(e) => setCamber(+e.target.value)}
                  />
                </label>
              )}
              {cat === 7 && (
                <p>
                  {t(
                    'Attach up to three photos of real parts. Describe where to install them below.',
                    'Joignez jusqu’à trois photos de pièces réelles. Indiquez leur emplacement.',
                  )}
                </p>
              )}
              <div>
                <div className="row field">
                  <b>
                    {cat === 8 ? t('Your prompt', 'Votre consigne') : t('Instructions', 'Instructions')}
                  </b>
                  {cat !== 8 && <span>{t('Optional', 'Facultatif')}</span>}
                </div>
                <div className="note">
                  <textarea
                    maxLength={1400}
                    rows={cat === 8 ? 7 : 2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={
                      cat === 0
                        ? t(
                            'e.g. Keep the roof and mirrors black…',
                            'Ex. Garder le toit et les rétros noirs…',
                          )
                        : t('Describe the look you want…', 'Décrivez votre idée…')
                    }
                  />
                  <div className="row gap-2">
                    <button
                      className="plain"
                      disabled={refs.length >= 3}
                      onClick={() => parts.current?.click()}
                    >
                      <ImagePlus />
                      {t('Add reference', 'Référence')}
                    </button>
                    {refs.map((r, i) => (
                      <button
                        className="ref"
                        key={i}
                        onClick={() => attach(refs.filter((_, j) => i !== j))}
                      >
                        <img src={r} />
                        <X />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {cat === 0 && src !== '/gt3.webp' && !lines.length && (
                <button className="wide" onClick={() => setPaint(true)}>
                  <Brush />
                  {t('Select area for free paint preview', 'Sélection pour un aperçu gratuit')}
                </button>
              )}
            </motion.div>
            <div className="generate">
              <button className="primary wide" onClick={() => review()}>
                <Aperture />
                {t('Generate preview', 'Générer un aperçu')}
              </button>
              <button className="plain wide provider connect" title={AI} onClick={() => open('ai')}>
                {keys[provider] ? (
                  <>
                    <i />
                    {models[provider]}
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
          if (!v && !busy) open('')
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="shade" />
          <Dialog.Content aria-describedby={undefined} className={'modal ' + dialog}>
            <div className="heading row">
              <Dialog.Title>{headings[dialog]}</Dialog.Title>
              <Dialog.Close className="plain square" title={t('Close', 'Fermer')} disabled={busy}>
                <X />
              </Dialog.Close>
            </div>
            {dialog === 'ai' && (
              <Connections
                {...{
                  t,
                  active: provider,
                  setActive: selectProvider,
                  close: () => open(''),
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
                    'Upload a car, choose a modification and describe the look. For a free paint preview, brush the body with Mask and choose a color. Use the shield to cover a license plate before sending.',
                    'Importez votre voiture et choisissez une modification. Pour un aperçu gratuit, peignez un masque puis choisissez une couleur. Le bouclier permet de cacher une plaque avant envoi.',
                  )}
                </p>
                <p>
                  {t(
                    'Generate with your provider, compare versions and export. Projects stay in this browser. Download a project file to keep a backup. AI previews cannot confirm real part fitment.',
                    'Générez avec votre fournisseur, comparez et exportez. Les projets restent dans ce navigateur. Téléchargez une sauvegarde. Les rendus ne garantissent pas la compatibilité des pièces.',
                  )}
                </p>
                <button className="primary" onClick={() => file.current?.click()}>
                  <Upload />
                  {t('Upload photo', 'Importer')}
                </button>
                <button onClick={() => go({ ...demo(), id: uid() })}>
                  {t('Try the demo', 'Essayer la démo')}
                </button>
                <a href={github}>GitHub ↗</a>
              </>
            )}
            {dialog === 'garage' && (
              <>
                <div className="row gap-2">
                  <button onClick={() => file.current?.click()}>
                    <Plus />
                    {t('Import photo or project', 'Importer une photo ou un projet')}
                  </button>
                  <button onClick={() => go({ ...demo(), id: uid() })}>{t('Demo car', 'Démo')}</button>
                </div>
                <div className="cars">
                  {items.map((v) => (
                    <div key={v.id}>
                      <button className="car" onClick={() => go(v)}>
                        <img src={v.versions[v.index].image} />
                        {v.title}
                      </button>
                      <div className="row">
                        <small>{v.versions.length} versions</small>
                        <span className="grow" />
                        <button
                          className="plain square"
                          title={t('Favorite', 'Favori')}
                          onClick={async () => {
                            const next = { ...v, favorite: !v.favorite }
                            await projects.put(next)
                            if (p.id === v.id) setP(next)
                            refresh()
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
                <img className="banner" src={preview || src} />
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
                    'Project files include original photos, saved versions and prompts. Share images only to keep the original private.',
                    'Le projet inclut les originaux, versions et consignes. Partagez uniquement l’image pour conserver l’original privé.',
                  )}
                </small>
              </>
            )}
            {dialog === 'review' && (
              <>
                {busy ? (
                  <div className="waiting">
                    <LoaderCircle className="spin" />
                    <h2>
                      {t('Working with', 'Traitement avec')} {providers[assistant ? 'claude' : provider]}
                    </h2>
                    <p>
                      {t(
                        'Cancelling may not stop provider billing.',
                        'Une annulation peut rester facturée par le fournisseur.',
                      )}
                    </p>
                    <button onClick={() => ctrl.current?.abort()}>{t('Cancel', 'Annuler')}</button>
                  </div>
                ) : (
                  <>
                    <div className="reviewPics">
                      {[src, ...refs].map((s, i) => (
                        <img key={i} src={s} />
                      ))}
                    </div>
                    <textarea
                      rows={5}
                      value={prompt}
                      maxLength={5000}
                      onChange={(e) => setPrompt(e.target.value)}
                    />
                    <button onClick={() => open('ai')} className="wide">
                      <PlugZap />
                      {assistant ? 'Claude' : AI}
                      <ChevronRight />
                    </button>
                    <small>
                      {t(
                        'Sends only the images above and this prompt to',
                        'Envoi des images ci-dessus et de la consigne à',
                      )}{' '}
                      {providers[assistant ? 'claude' : provider]} ·{' '}
                      {models[assistant ? 'claude' : provider]}{' '}
                      {assistant || !['codex', 'openrouter'].includes(provider)
                        ? t('via our stateless relay.', 'via notre relais sans stockage.')
                        : '.'}{' '}
                      {t(
                        'Provider quotas or charges apply.',
                        'Quotas et tarifs du fournisseur applicables.',
                      )}{' '}
                      {lines.length > 0 &&
                        t(
                          'Mask applied locally to the result.',
                          'Masque appliqué au résultat localement.',
                        )}
                    </small>
                    {rate && (
                      <small>
                        OpenRouter · {t('Indicative output rate', 'Tarif indicatif en sortie')} {rate}
                      </small>
                    )}
                    {choice &&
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
                        !prompt.trim() ||
                        !!(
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
                      {!keys[assistant ? 'claude' : provider]
                        ? t('Set up AI', 'Configurer l’IA')
                        : assistant
                          ? t('Refine prompt', 'Améliorer la consigne')
                          : t('Send & generate', 'Envoyer et générer')}
                    </button>
                    {!assistant && keys.claude && (
                      <button onClick={() => assist(true)}>
                        {t('Review with Claude', 'Analyser avec Claude')}
                      </button>
                    )}
                    <details>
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
                        {t('Copy prompt', 'Copier')}
                      </button>
                      <button
                        onClick={async () =>
                          save(await exported(src, undefined, 'image/png'), 'source.png')
                        }
                      >
                        <Download />
                        {t('Source image', 'Photo source')}
                      </button>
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
      {msg && (
        <div role="status" className="toast">
          {msg}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js').catch(() => {})
