import { PhotoType } from './PhotoType'
import { isMovie } from './viewVideo'
import { Choice } from './Choice'
import { scenes } from './Scene'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Camera,
  Check,
  ClipboardPaste,
  FolderOpen,
  ImagePlus,
  Images,
  LoaderCircle,
  LockKeyhole,
  RotateCw,
  Upload,
} from 'lucide-react'
import { photoAccept, collect, newView, viewsOf } from './views'
import { maxViews, type View } from './storage'
import { canvas, picture } from './images'
import { demo, restore, uid, type Project } from './storage'
import type { Translate } from './options'
import './import.css'

type Selection = {
  interior: boolean
  image: string
  name: string
  size: string
  turns: number
  scene: number
  extras: View[]
}
async function rotated(picked: Selection) {
  let image = picked.image
  if (picked.turns) {
    const src = await picture(image)
    const c = picked.turns % 2 ? canvas(src.height, src.width) : canvas(src.width, src.height)
    const ctx = c.getContext('2d')!
    ctx.translate(c.width / 2, c.height / 2)
    ctx.rotate((picked.turns * Math.PI) / 2)
    ctx.drawImage(src, -src.width / 2, -src.height / 2)
    image = c.toDataURL('image/webp', 0.94)
  }
  return image
}
function editable(el: EventTarget | null) {
  return (
    el instanceof HTMLElement &&
    (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
  )
}
export function usePhotoImport(
  t: Translate,
  dialog: string,
  open: (value: string) => void,
  go: (p: Project, scene?: number, identify?: boolean) => void,
  enabled: boolean,
) {
  const [picked, select] = useState<Selection>()
  const [message, error] = useState('')
  const [working, wait] = useState(false)
  const [dragging, drag] = useState(false)
  const reading = useRef<AbortController | null>(null)
  const serial = useRef(0)
  const file = useRef<HTMLInputElement>(null)
  const allowed = enabled && (!dialog || dialog === 'importPhoto' || dialog === 'garage')
  useEffect(() => {
    if (dialog !== 'importPhoto') {
      reading.current?.abort()
      serial.current++
      select(undefined)
      error('')
      wait(false)
      drag(false)
    }
  }, [dialog])
  function show() {
    if (enabled) open('importPhoto')
  }
  async function prepare(list: FileList | File[]) {
    if (!enabled || !list.length) return
    show()
    const seq = ++serial.current
    error('')
    reading.current?.abort()
    const controller = new AbortController()
    reading.current = controller
    const files = Array.from(list)
    if (
      list.length > maxViews ||
      (list.length > 1 && files.some((f) => /\.opencarmods$/i.test(f.name)))
    ) {
      wait(false)
      error(
        t(
          'Choose up to 12 photos, one video or one project.',
          'Choisissez jusqu’à 12 photos, une vidéo ou un projet.',
        ),
      )
      return
    }
    const f = list[0]
    const archive = /\.opencarmods$/i.test(f.name)
    wait(true)
    try {
      if (archive) {
        const project = await restore(f)
        for (const view of viewsOf(project))
          for (const v of view.versions) {
            if (seq !== serial.current) return
            await picture(v.image)
          }
        if (seq === serial.current) go(project)
      } else {
        const [first, ...extras] = await collect(files, maxViews, controller.signal)
        const image = first.versions[0].image
        const img = await picture(image)
        const name = f.name.replace(/\.[^.]*$/, '').slice(0, 100)
        if (seq === serial.current)
          select({
            interior: !!first.interior,
            extras,
            image,
            name:
              /^(image|blob|pasted-image|camera)$/i.test(name) || !name
                ? t('My car', 'Ma voiture')
                : name,
            size: img.width + ' × ' + img.height,
            turns: 0,
            scene: 0,
          })
      }
    } catch {
      if (seq === serial.current)
        error(
          archive
            ? t(
                'Invalid project. Choose an OpenCarMods file under 100 MB.',
                'Projet illisible. Choisissez un fichier OpenCarMods de moins de 100 Mo.',
              )
            : isMovie(f)
              ? t(
                  'Use a playable 2–120 second video up to 250 MB.',
                  'Choisissez une vidéo lisible de 2 à 120 s et de 250 Mo maximum.',
                )
              : f.size > 25000000
                ? t(
                    'This photo exceeds 25 MB. Choose a smaller file.',
                    'Cette photo dépasse 25 Mo. Choisissez un fichier plus léger.',
                  )
                : t(
                    'Cannot read this photo. Try a JPEG, PNG or WebP under 55 megapixels.',
                    'Photo illisible. Essayez un JPEG, PNG ou WebP de moins de 55 mégapixels.',
                  ),
        )
    } finally {
      if (seq === serial.current) wait(false)
    }
  }
  async function accept(identify = false) {
    if (!picked || working) return
    const seq = ++serial.current
    wait(true)
    try {
      const image = await rotated(picked)
      if (seq === serial.current)
        go(
          {
            ...demo(),
            id: uid(),
            title: picked.name.trim() || t('My car', 'Ma voiture'),
            others: picked.extras,
            interior: picked.interior,
            versions: [{ image, name: 'Original' }],
            index: 0,
          },
          picked.scene,
          identify,
        )
    } catch {
      error(t('Could not prepare this image.', 'Impossible de préparer cette image.'))
    } finally {
      if (seq === serial.current) wait(false)
    }
  }
  async function paste() {
    const seq = ++serial.current
    try {
      const data = await navigator.clipboard.read()
      for (const entry of data) {
        const type = entry.types.find((type) => type.startsWith('image/'))
        if (!type) continue
        const blob = await entry.getType(type)
        if (seq === serial.current) await prepare([new File([blob], 'pasted-image', { type })])
        return
      }
      if (seq === serial.current) error(t('Copy an image first.', 'Copiez d’abord une image.'))
    } catch {
      if (seq === serial.current)
        error(
          t(
            'Clipboard unavailable. Paste with Ctrl / ⌘ + V or choose a file.',
            'Presse-papiers inaccessible. Utilisez Ctrl / ⌘ + V ou choisissez un fichier.',
          ),
        )
    }
  }
  useEffect(() => {
    function dragOver(e: DragEvent) {
      if (!e.dataTransfer?.types.includes('Files')) return
      e.preventDefault()
      if (!allowed) return
      e.dataTransfer.dropEffect = 'copy'
      drag(true)
    }
    function leave(e: DragEvent) {
      if (!e.relatedTarget) drag(false)
    }
    function drop(e: DragEvent) {
      drag(false)
      if (!e.dataTransfer?.files.length) return
      if (dialog && !allowed && e.target instanceof HTMLInputElement && e.target.type === 'file') return
      e.preventDefault()
      if (allowed) void prepare(e.dataTransfer.files)
    }
    function clipboard(e: ClipboardEvent) {
      if (!allowed || editable(e.target) || !e.clipboardData?.files.length) return
      e.preventDefault()
      void prepare(e.clipboardData.files)
    }
    function shortcut(e: KeyboardEvent) {
      if (!allowed || editable(e.target) || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'o')
        return
      e.preventDefault()
      file.current?.click()
    }
    window.addEventListener('dragover', dragOver)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    window.addEventListener('paste', clipboard)
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('dragover', dragOver)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
      window.removeEventListener('paste', clipboard)
      window.removeEventListener('keydown', shortcut)
    }
  })
  const choose = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.currentTarget.files ?? [])
    e.currentTarget.value = ''
    if (files.length) void prepare(files)
  }
  return { file, choose, prepare, show, dragging, working, message, picked, select, accept, paste }
}

export function PhotoImport({ t, source }: { t: Translate; source: ReturnType<typeof usePhotoImport> }) {
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const { picked, working, select, accept, choose, message, paste } = source
  const browse = () => source.file.current?.click()
  const mac = /Mac|iPhone|iPad/.test(navigator.platform)
  return (
    <div className="importFlow">
      <input ref={camera} type="file" hidden accept="image/*" capture="environment" onChange={choose} />
      <input ref={gallery} type="file" hidden multiple accept={photoAccept} onChange={choose} />
      {working ? (
        <div className="photoWait" role="status">
          <LoaderCircle className="rotor" />
          {t('Preparing your photo…', 'Préparation de la photo…')}
        </div>
      ) : (
        <>
          {message && (
            <div className="importError" role="alert">
              {message}
            </div>
          )}
          {picked ? (
            <>
              <div className="importPreview">
                <img
                  alt={t('Selected photo', 'Photo sélectionnée')}
                  src={picked.image}
                  style={{
                    transform: 'rotate(' + picked.turns * 90 + 'deg)',
                    ...(picked.turns % 2
                      ? { width: 'min(54vw, 34dvh)', height: 'min(82vw, 48dvh)' }
                      : {}),
                  }}
                />
                <span>
                  {picked.turns % 2 ? picked.size.split(' × ').reverse().join(' × ') : picked.size}
                </span>
                <button
                  title={t('Rotate right', 'Pivoter à droite')}
                  onClick={() => select({ ...picked, turns: (picked.turns + 1) % 4 })}
                >
                  <RotateCw />
                </button>
              </div>
              {!!picked.extras.length && (
                <div className="importSet">
                  <small>
                    {picked.extras.length + 1}{' '}
                    {t(
                      'views · Tap to choose the first photo. Background and analysis apply only to this view.',
                      'vues · Touchez la photo de départ. Le décor et l’analyse concernent cette vue uniquement.',
                    )}
                  </small>
                  <div>
                    {[{ ...newView(picked.image), interior: picked.interior }, ...picked.extras].map(
                      (v, i) => (
                        <button
                          key={i}
                          aria-pressed={!i}
                          aria-label={t('View ', 'Vue ') + (i + 1)}
                          onClick={async () => {
                            if (!i) return
                            const others = picked.extras.slice()
                            others[i - 1] = {
                              ...newView(await rotated(picked)),
                              interior: picked.interior,
                            }
                            const image = v.versions[0].image
                            const img = await picture(image)
                            select((current) =>
                              current !== picked
                                ? current
                                : {
                                    ...picked,
                                    interior: !!v.interior,
                                    scene: 0,
                                    image,
                                    size: img.width + ' × ' + img.height,
                                    extras: others,
                                    turns: 0,
                                  },
                            )
                          }}
                        >
                          <img alt="" src={v.versions[0].image} />
                          {v.interior && (
                            <small className="insideTag">{t('Interior', 'Habitacle')}</small>
                          )}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              )}
              <PhotoType
                t={t}
                interior={picked.interior}
                change={(interior) => select({ ...picked, interior, scene: 0 })}
              />
              <label>
                {t('Project name', 'Nom du projet')}
                <input
                  maxLength={100}
                  value={picked.name}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => select({ ...picked, name: e.target.value })}
                />
              </label>
              {!picked.interior && (
                <label>
                  {t('Background', 'Décor')}
                  <Choice value={picked.scene} onValueChange={(v) => select({ ...picked, scene: +v })}>
                    {scenes(t).map(([name], i) => (
                      <option key={i} value={i}>
                        {name}
                        {i ? ' · ' + t('AI', 'IA') : ''}
                      </option>
                    ))}
                  </Choice>
                </label>
              )}
              {!picked.interior && !picked.scene && (
                <button type="button" className="identifyUpload" onClick={() => accept(true)}>
                  {t('Use photo & identify vehicle', 'Importer et identifier le véhicule')}{' '}
                  <ArrowRight />
                </button>
              )}
              <div className="row gap-2">
                <button onClick={() => select(undefined)}>
                  {t('Change photo', 'Changer de photo')}
                </button>
                <button className="primary grow" onClick={() => accept()}>
                  <Check />
                  {picked.scene
                    ? t('Prepare scene', 'Préparer le décor')
                    : picked.extras.length
                      ? t('Use views', 'Importer les vues')
                      : t('Use photo', 'Utiliser la photo')}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="mobileSources">
                <button className="primary" onClick={() => camera.current?.click()}>
                  <Camera />
                  {t('Take a photo', 'Prendre une photo')}
                  <ArrowRight />
                </button>
                <button onClick={() => gallery.current?.click()}>
                  <Images />
                  {t('Choose from library', 'Choisir dans la galerie')}
                  <ArrowRight />
                </button>
              </div>
              <div className="deskSources">
                <button className="dropArea" onClick={browse}>
                  <span>
                    <ImagePlus />
                  </span>
                  <b>{t('Drop your car photo here', 'Déposez la photo de votre voiture ici')}</b>
                  <small>
                    {t('JPEG, PNG, WebP, AVIF · Up to 25 MB', 'JPEG, PNG, WebP, AVIF · 25 Mo max.')}
                  </small>
                  <strong>
                    <Upload />
                    {t('Choose a file', 'Choisir un fichier')}
                  </strong>
                </button>
                <button className="plain pastePhoto" onClick={paste}>
                  <ClipboardPaste />
                  {t('Paste an image', 'Coller une image')}
                  <kbd>{mac ? '⌘' : 'Ctrl'} + V</kbd>
                </button>
              </div>
              <p>
                {t(
                  'Keep the whole car in frame. One photo is enough, or select up to 12 angles or a walkaround video.',
                  'Cadrez la voiture entière. Une photo suffit. Vous pouvez aussi choisir jusqu’à 12 angles ou une vidéo du tour de la voiture.',
                )}
              </p>
              <button className="plain openArchive" onClick={browse}>
                <FolderOpen />
                {t('Open a saved project', 'Ouvrir un projet sauvegardé')}
                <small>.opencarmods</small>
              </button>
            </>
          )}
        </>
      )}
      <small className="privatePhoto">
        <LockKeyhole />
        {t(
          'Saved on this device. No AI request on import.',
          'Stockage sur cet appareil. Aucun envoi à l’IA à l’import.',
        )}
      </small>
    </div>
  )
}
