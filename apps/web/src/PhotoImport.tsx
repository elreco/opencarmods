import { pasteKey, selectionError, useMediaInput } from './useMediaInput'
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
  Plus,
  X,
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
export function usePhotoImport(
  t: Translate,
  dialog: string,
  open: (value: string) => void,
  go: (p: Project, scene?: number, identify?: boolean) => void,
  enabled: boolean,
  connecting: boolean,
) {
  const [picked, select] = useState<Selection>()
  const [message, error] = useState('')
  const [working, wait] = useState(false)
  const reading = useRef<AbortController | null>(null)
  const serial = useRef(0)
  const file = useRef<HTMLInputElement>(null)
  const allowed = enabled && (!dialog || dialog === 'importPhoto' || dialog === 'garage')
  useEffect(() => {
    if (dialog !== 'importPhoto' && !connecting) {
      reading.current?.abort()
      serial.current++
      select(undefined)
      error('')
      wait(false)
    }
  }, [dialog, connecting])
  function show() {
    if (enabled) open('importPhoto')
  }
  async function prepare(list: FileList | File[]) {
    if (!allowed || working || !list.length) return
    show()
    const seq = ++serial.current
    error('')
    reading.current?.abort()
    const controller = new AbortController()
    reading.current = controller
    const files = Array.from(list)
    const room = maxViews - (picked ? picked.extras.length + 1 : 0)
    const f = files[0]
    const archive = !picked && files.length === 1 && /\.opencarmods$/i.test(f.name)
    const problem = !archive && selectionError(files, room, t)
    if (problem) {
      error(problem)
      return
    }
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
        const fresh = await collect(files, room, controller.signal)
        if (seq !== serial.current) return
        if (picked) {
          select({ ...picked, extras: [...picked.extras, ...fresh] })
          return
        }
        const [first, ...extras] = fresh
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
            scene: 1,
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
              : files.some((file) => file.size > 25000000)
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
  async function accept(scene = 0, identify = false) {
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
            defaultScene: scene || undefined,
            interior: picked.interior,
            versions: [{ image, name: 'Original' }],
            index: 0,
          },
          scene,
          identify,
        )
    } catch {
      error(t('Could not prepare this image.', 'Impossible de préparer cette image.'))
    } finally {
      if (seq === serial.current) wait(false)
    }
  }
  const { dragging, paste } = useMediaInput(allowed && !working, file, prepare, error, t)
  const choose = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.currentTarget.files ?? [])
    e.currentTarget.value = ''
    if (files.length) void prepare(files)
  }
  return { file, choose, prepare, show, dragging, working, message, picked, select, accept, paste }
}

export function PhotoImport({
  t,
  source,
  connected,
  connect,
  provider,
}: {
  t: Translate
  source: ReturnType<typeof usePhotoImport>
  connected: boolean
  connect: () => void
  provider: string
}) {
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const { picked, working, select, accept, choose, message, paste } = source
  const browse = () => source.file.current?.click()
  const count = picked ? picked.extras.length + 1 : 0
  const exteriors = picked
    ? Number(!picked.interior) + picked.extras.filter((v) => !v.interior).length
    : 0
  const renders = picked?.scene ? exteriors : 0
  async function activate(index: number, remove = false) {
    if (!picked || !index) return
    const others = picked.extras.slice()
    const next = others[index - 1]
    if (remove) others.splice(index - 1, 1)
    else others[index - 1] = { ...newView(await rotated(picked)), interior: picked.interior }
    const image = next.versions[0].image
    const img = await picture(image)
    select((current) =>
      current !== picked
        ? current
        : {
            ...picked,
            interior: !!next.interior,
            image,
            size: img.width + ' × ' + img.height,
            extras: others,
            turns: 0,
          },
    )
  }
  return (
    <div className="importFlow">
      <input ref={camera} type="file" hidden accept="image/*" capture="environment" onChange={choose} />
      <input ref={gallery} type="file" hidden multiple accept={photoAccept} onChange={choose} />
      {working ? (
        <div className="photoWait" role="status">
          <LoaderCircle className="rotor" />
          {t('Preparing views…', 'Préparation des vues…')}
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
                      ? { width: 'min(245px, 27dvh)', height: 'min(82vw, 48dvh)' }
                      : {}),
                  }}
                />
                <span>
                  {picked.turns % 2 ? picked.size.split(' × ').reverse().join(' × ') : picked.size}
                </span>
                <button
                  aria-label={t('Rotate right', 'Pivoter à droite')}
                  data-tip={t('Rotate right', 'Pivoter à droite')}
                  onClick={() => select({ ...picked, turns: (picked.turns + 1) % 4 })}
                >
                  <RotateCw />
                </button>
                <button
                  className="removeSelected"
                  aria-label={t('Remove this view', 'Retirer cette vue')}
                  data-tip={t('Remove this view', 'Retirer cette vue')}
                  onClick={() => (count > 1 ? activate(1, true) : select(undefined))}
                >
                  <X />
                </button>
              </div>
              <div className="importViewActions">
                <b>
                  {t('Views', 'Vues')} {count}/{maxViews}
                </b>
                {count < maxViews && (
                  <>
                    <button className="addMore" onClick={() => gallery.current?.click()}>
                      <Plus />
                      {t('Add views', 'Ajouter des vues')}
                    </button>
                    <button
                      className="cameraMore"
                      aria-label={t('Take a photo', 'Prendre une photo')}
                      onClick={() => camera.current?.click()}
                    >
                      <Camera />
                    </button>
                    <button
                      className="pastePhoto"
                      aria-label={t('Paste an image', 'Coller une image')}
                      onClick={paste}
                    >
                      <ClipboardPaste />
                      <kbd>{pasteKey} + V</kbd>
                    </button>
                  </>
                )}
              </div>
              {!!picked.extras.length && (
                <div className="importSet">
                  <small>
                    {t(
                      'Choose the main view. Check the type of each photo.',
                      'Choisissez la vue principale et vérifiez le type de chaque photo.',
                    )}
                  </small>
                  <div>
                    {[{ ...newView(picked.image), interior: picked.interior }, ...picked.extras].map(
                      (v, i) => (
                        <button
                          key={i}
                          aria-pressed={!i}
                          aria-label={t('View ', 'Vue ') + (i + 1)}
                          onClick={() => activate(i)}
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
                change={(interior) => select({ ...picked, interior })}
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
              {exteriors > 0 && (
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
              {!picked.interior && (
                <button type="button" className="identifyUpload" onClick={() => accept(0, true)}>
                  {t('Identify vehicle from original', 'Identifier le véhicule sur l’original')}{' '}
                  <ArrowRight />
                </button>
              )}
              {renders > 0 && (
                <small className="renderCount">
                  {connected ? provider + ' · ' : ''}
                  {renders}{' '}
                  {t(
                    renders === 1 ? 'exterior view' : 'exterior views',
                    renders === 1 ? 'vue extérieure' : 'vues extérieures',
                  )}{' '}
                  ·{' '}
                  {t(
                    'One AI request each. Credits may apply. Originals are saved.',
                    'Un rendu IA par vue. Des crédits peuvent être facturés. Originaux conservés.',
                  )}
                </small>
              )}
              <div className="row gap-2">
                {renders > 0 ? (
                  <button onClick={() => accept()}>{t('Use originals', 'Garder les originaux')}</button>
                ) : (
                  <button onClick={() => select(undefined)}>{t('Start over', 'Recommencer')}</button>
                )}
                <button
                  className="primary grow"
                  onClick={() =>
                    renders && !connected ? connect() : accept(renders ? picked.scene : 0)
                  }
                >
                  <Check />
                  {renders
                    ? connected
                      ? t('Create & render', 'Créer et générer') + ' · ' + renders
                      : t('Connect AI', 'Connecter une IA')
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
                  <b>{t('Drop your car photos here', 'Déposez vos photos ici')}</b>
                  <small>
                    {t(
                      'JPEG, PNG, WebP, AVIF · 25 MB per photo',
                      'JPEG, PNG, WebP, AVIF · 25 Mo par photo',
                    )}
                  </small>
                  <strong>
                    <Images />
                    {t('Choose photos or video', 'Choisir des photos ou une vidéo')}
                  </strong>
                </button>
                <button className="plain pastePhoto" onClick={paste}>
                  <ClipboardPaste />
                  {t('Paste an image', 'Coller une image')}
                  <kbd>{pasteKey} + V</kbd>
                </button>
              </div>
              <p>
                {t(
                  'One photo is enough. Add up to 12 views together or one at a time, or choose a walkaround video.',
                  'Une photo suffit. Ajoutez jusqu’à 12 vues en une ou plusieurs fois, ou choisissez une vidéo du tour de la voiture.',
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
      {(!picked || !renders) && (
        <small className="privatePhoto">
          <LockKeyhole />
          {t(
            'Saved on this device. No AI request on import.',
            'Stockage sur cet appareil. Aucun envoi à l’IA à l’import.',
          )}
        </small>
      )}
    </div>
  )
}
