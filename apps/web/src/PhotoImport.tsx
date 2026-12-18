import { pasteKey, selectionError, useMediaInput } from './useMediaInput'
import { CarProfile } from './CarProfile'
import type { Provider } from './ai'
import { CarSeat } from './PhotoType'
import { isMovie } from './viewVideo'
import { Choice } from './Choice'
import { scenes } from './Scene'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  ScanLine,
  Camera,
  Car,
  Check,
  ClipboardPaste,
  FolderOpen,
  ImagePlus,
  Images,
  LoaderCircle,
  LockKeyhole,
  RotateCw,
  Trash2,
  Plus,
  X,
} from 'lucide-react'
import { photoAccept, collect, newView, viewsOf, withViews } from './views'
import { maxViews, type View, type Vehicle } from './storage'
import { canvas, picture } from './images'
import { demo, restore, uid, type Project } from './storage'
import type { Translate } from './options'
import './import.css'

type Photo = { image: string; interior: boolean; turns: number; areas?: Vehicle['protectedAreas'] }
type Selection = {
  vehicle?: Vehicle
  photos: Photo[]
  active: number
  name: string
  scene: number
}
async function rotated(picked: Photo) {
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
  go: (p: Project, scene?: number) => void,
  enabled: boolean,
  connecting: boolean,
) {
  const [picked, select] = useState<Selection>()
  const [message, error] = useState('')
  const [working, wait] = useState<'adding' | 'creating' | 'profile' | ''>('')
  const [profile, review] = useState('')
  const queued = useRef<File[][]>([])
  const reading = useRef<AbortController | null>(null)
  const serial = useRef(0)
  const file = useRef<HTMLInputElement>(null)
  const allowed = enabled && !profile && (!dialog || dialog === 'importPhoto' || dialog === 'garage')
  useEffect(() => {
    if (dialog !== 'importPhoto' && !connecting) {
      reading.current?.abort()
      reading.current = null
      serial.current++
      queued.current = []
      review('')
      error('')
      wait('')
    }
  }, [dialog, connecting])
  function show() {
    if (enabled) open('importPhoto')
  }
  async function prepare(list: FileList | File[]) {
    if (!allowed || !list.length) return
    if (working && working !== 'adding') return
    if (working === 'adding' || reading.current) {
      if (queued.current.length < maxViews) queued.current.push(Array.from(list))
      return
    }
    show()
    const seq = ++serial.current
    error('')
    const files = Array.from(list)
    const room = maxViews - (picked?.photos.length ?? 0)
    const f = files[0]
    const archive = !picked && files.length === 1 && /\.opencarmods$/i.test(f.name)
    const problem = !archive && selectionError(files, room, t)
    if (problem) {
      error(problem)
      return
    }
    const controller = new AbortController()
    reading.current = controller
    wait(archive ? 'creating' : 'adding')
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
        const photos = fresh.map((v) => ({
          image: v.versions[0].image,
          interior: !!v.interior,
          turns: 0,
        }))
        if (picked) {
          select(
            (current) =>
              current && {
                ...current,
                photos: [...current.photos, ...photos],
                active: current.photos.length,
              },
          )
          return
        }
        const name = f.name.replace(/\.[^.]*$/, '').slice(0, 100)
        select({
          photos,
          active: 0,
          name:
            /^(image|blob|pasted-image|camera)$/i.test(name) || !name ? t('My car', 'Ma voiture') : name,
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
      if (seq === serial.current) {
        reading.current = null
        wait('')
      }
    }
  }
  useEffect(() => {
    if (working || !allowed || reading.current) return
    const next = queued.current.shift()
    if (next) void prepare(next)
  })
  async function showProfile() {
    if (!picked || working) return
    const seq = ++serial.current
    wait('profile')
    try {
      const image = await rotated(picked.photos[picked.active])
      if (seq === serial.current) review(image)
    } catch {
      if (seq === serial.current)
        error(t('Could not prepare this image.', 'Impossible de préparer cette image.'))
    } finally {
      if (seq === serial.current) wait('')
    }
  }
  async function accept(scene = 0) {
    if (!picked || working) return
    const seq = ++serial.current
    wait('creating')
    try {
      const all: View[] = []
      for (const photo of picked.photos) {
        all.push({
          ...newView(await rotated(photo)),
          interior: photo.interior,
          areas: photo.areas,
          protectedIndex: photo.areas?.length ? 0 : undefined,
        })
        if (seq !== serial.current) return
      }
      go(
        withViews(
          {
            ...demo(),
            id: uid(),
            title: picked.name.trim() || t('My car', 'Ma voiture'),
            sceneSelectionFixed: true,
            defaultScene: scene || undefined,
            vehicle: picked.vehicle,
          },
          all,
          picked.active,
        ),
        scene,
      )
      select(undefined)
    } catch {
      error(t('Could not prepare this image.', 'Impossible de préparer cette image.'))
    } finally {
      if (seq === serial.current) wait('')
    }
  }
  const { dragging, paste } = useMediaInput(
    allowed && (!working || working === 'adding'),
    file,
    prepare,
    error,
    t,
  )
  const choose = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.currentTarget.files ?? [])
    e.currentTarget.value = ''
    if (files.length) void prepare(files)
  }
  return {
    file,
    choose,
    show,
    dragging,
    working,
    message,
    picked,
    select,
    accept,
    paste,
    profile,
    showProfile,
    back: () => review(''),
  }
}

export function PhotoImport({
  t,
  source,
  connected,
  connect,
  provider,
  modelProvider,
}: {
  t: Translate
  source: ReturnType<typeof usePhotoImport>
  connected: boolean
  connect: () => void
  provider: string
  modelProvider: Provider
}) {
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const { picked, working, select, accept, choose, message, paste } = source
  const browse = () => source.file.current?.click()
  const count = picked?.photos.length ?? 0
  const photo = picked?.photos[picked.active]
  const exteriors = picked?.photos.filter((v) => !v.interior).length ?? 0
  const renders = picked?.scene ? exteriors : 0
  const [dimensions, size] = useState([0, 0])
  const activeThumb = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    activeThumb.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [picked?.active, count, source.profile])

  function updatePhoto(patch: Partial<Photo>) {
    if (!picked) return
    select({
      ...picked,
      photos: picked.photos.map((v, i) => (i === picked.active ? { ...v, ...patch } : v)),
    })
  }
  function removePhoto() {
    if (!picked) return
    const photos = picked.photos.filter((_, i) => i !== picked.active)
    select(photos.length ? { ...picked, photos, active: Math.max(0, picked.active - 1) } : undefined)
  }
  if (source.profile && picked && photo)
    return (
      <div className="importProfile">
        <button className="plain returnPhotos" onClick={source.back}>
          <ArrowLeft />
          {t('Back to photos', 'Retour aux photos')} · {count}
        </button>
        <CarProfile
          t={t}
          provider={modelProvider}
          src={source.profile}
          vehicle={picked.vehicle ? { ...picked.vehicle, protectedAreas: photo.areas } : undefined}
          connect={connect}
          save={(vehicle, analyzed) => {
            select({
              ...picked,
              vehicle: vehicle ? { ...vehicle, protectedAreas: undefined } : undefined,
              photos: picked.photos.map((v, i) => ({
                ...v,
                areas: !vehicle
                  ? undefined
                  : i === picked.active && analyzed
                    ? vehicle.protectedAreas
                    : v.areas,
              })),
            })
            source.back()
          }}
        />
      </div>
    )
  return (
    <div className="importFlow">
      <input ref={camera} type="file" hidden accept="image/*" capture="environment" onChange={choose} />
      <input ref={gallery} type="file" hidden multiple accept={photoAccept} onChange={choose} />
      {working && !picked ? (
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
          {picked && photo ? (
            <>
              <div className="importPreview">
                <img
                  alt={t('Selected photo', 'Photo sélectionnée')}
                  src={photo.image}
                  onLoad={({ currentTarget: img }) => size([img.naturalWidth, img.naturalHeight])}
                  style={{
                    transform: 'rotate(' + photo.turns * 90 + 'deg)',
                    ...(photo.turns % 2
                      ? { width: 'var(--preview-size, min(245px, 27dvh))', height: 'min(82vw, 48dvh)' }
                      : {}),
                  }}
                />
                <span>
                  {t('View ', 'Vue ')}
                  {picked.active + 1} ·{' '}
                  {(photo.turns % 2 ? [...dimensions].reverse() : dimensions).join(' × ')}
                </span>
                <button
                  aria-label={t('Rotate right', 'Pivoter à droite')}
                  data-tip={t('Rotate right', 'Pivoter à droite')}
                  disabled={working === 'profile'}
                  onClick={() => updatePhoto({ areas: undefined, turns: (photo.turns + 1) % 4 })}
                >
                  <RotateCw />
                </button>
                <button
                  className="removeSelected"
                  disabled={!!working}
                  aria-label={t('Remove this view', 'Retirer cette vue')}
                  data-tip={t('Remove this view', 'Retirer cette vue')}
                  onClick={removePhoto}
                >
                  <X />
                </button>
              </div>
              <div className="viewTypeRow">
                <div aria-live="polite">
                  <b>
                    {photo.interior ? <CarSeat /> : <Car />}
                    {t('Photo ', 'Photo ')}
                    {picked.active + 1} ·{' '}
                    {photo.interior ? t('Interior', 'Intérieur') : t('Exterior', 'Extérieur')}
                  </b>
                  <small>
                    {photo.interior
                      ? t('Keeps its original background', 'Décor d’origine conservé')
                      : picked.scene
                        ? t('Background', 'Décor') + ' · ' + scenes(t)[picked.scene][0]
                        : t('Original background', 'Décor d’origine')}
                  </small>
                </div>
                <button
                  type="button"
                  disabled={!!working}
                  onClick={() => updatePhoto({ interior: !photo.interior, areas: undefined })}
                >
                  {photo.interior
                    ? t('Mark as exterior', 'Classer en extérieur')
                    : t('Mark as interior', 'Classer en intérieur')}
                </button>
              </div>
              <div className="importViewActions">
                <b>
                  {t('Views', 'Vues')}{' '}
                  <small>
                    {count}/{maxViews}
                  </small>
                </b>
                {count > 1 && (
                  <button
                    className="clearViews"
                    disabled={!!working}
                    aria-label={t('Clear all views', 'Retirer toutes les vues')}
                    data-tip={t('Clear all views', 'Retirer toutes les vues')}
                    onClick={() => {
                      if (
                        confirm(
                          t(
                            'Remove all photos and start over?',
                            'Retirer toutes les photos et recommencer ?',
                          ),
                        )
                      )
                        select(undefined)
                    }}
                  >
                    <Trash2 />
                  </button>
                )}
                {count < maxViews && (
                  <>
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
                      {t('Paste', 'Coller')}
                      <kbd>{pasteKey} + V</kbd>
                    </button>
                  </>
                )}
              </div>
              <div className="importRail">
                <div className="importSet">
                  <div>
                    {picked.photos.map((v, i) => (
                      <button
                        key={i}
                        aria-pressed={i === picked.active}
                        ref={i === picked.active ? activeThumb : null}
                        aria-label={
                          t('View ', 'Vue ') +
                          (i + 1) +
                          ' · ' +
                          (v.interior ? t('Interior', 'Intérieur') : t('Exterior', 'Extérieur'))
                        }
                        onClick={() => select({ ...picked, active: i })}
                      >
                        <img
                          alt=""
                          className={v.turns % 2 ? 'turned' : undefined}
                          src={v.image}
                          style={{ transform: 'rotate(' + v.turns * 90 + 'deg)' }}
                        />
                        <small className={v.interior ? 'insideTag' : 'outsideTag'}>
                          {v.interior ? t('Interior', 'Intérieur') : t('Exterior', 'Extérieur')}
                        </small>
                      </button>
                    ))}
                  </div>
                </div>
                {count < maxViews && (
                  <button
                    className="addMore"
                    aria-label={t('Add views', 'Ajouter des vues')}
                    onClick={() => gallery.current?.click()}
                  >
                    {working === 'adding' ? (
                      <>
                        <LoaderCircle className="rotor" />
                        <span role="status">{t('Adding…', 'Ajout…')}</span>
                      </>
                    ) : (
                      <>
                        <Plus />
                        {t('Add', 'Ajouter')}
                      </>
                    )}
                  </button>
                )}
              </div>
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
                  <span>
                    {t('Background', 'Décor')}{' '}
                    <small aria-hidden="true">
                      ·{' '}
                      {t(exteriors === 1 ? 'Photo ' : 'Photos ', exteriors === 1 ? 'Photo ' : 'Photos ')}
                      {picked.photos.flatMap((v, i) => (v.interior ? [] : [i + 1])).join(', ')}
                    </small>
                  </span>
                  <Choice value={picked.scene} onValueChange={(v) => select({ ...picked, scene: +v })}>
                    {scenes(t).map(([name], i) => (
                      <option key={i} value={i}>
                        {name}
                        {i ? ' · ' + t('AI', 'IA') : ' · ' + t('No AI', 'Sans IA')}
                      </option>
                    ))}
                  </Choice>
                </label>
              )}
              {!photo.interior && (
                <button
                  type="button"
                  className="identifyUpload"
                  disabled={!!working}
                  onClick={source.showProfile}
                >
                  <ScanLine />
                  <span>
                    {picked.vehicle
                      ? picked.vehicle.make + ' ' + picked.vehicle.model
                      : t('Vehicle details', 'Fiche du véhicule')}
                  </span>
                  <small>{picked.vehicle ? t('Edit', 'Modifier') : t('Optional', 'Facultatif')}</small>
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
                <button
                  className="primary grow"
                  disabled={!!working}
                  onClick={() =>
                    renders && !connected ? connect() : accept(renders ? picked.scene : 0)
                  }
                >
                  {working === 'creating' ? <LoaderCircle className="rotor" /> : <Check />}
                  {renders
                    ? connected
                      ? t('Create & render', 'Créer et générer') + ' · ' + renders
                      : t('Connect AI', 'Connecter une IA')
                    : t('Create project', 'Créer le projet')}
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
