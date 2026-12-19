import { SignatureSwitch, useSignature } from './SignatureSwitch'
import { useEffect, useState } from 'react'
import {
  Download,
  X,
  Share2,
  FolderDown,
  FileImage,
  Images,
  ChevronRight,
  LoaderCircle,
} from 'lucide-react'
import { sheet, sheetImage, type Workshop } from './garage'
import { exported, save, readPhoto } from './images'
import { archive, type Project } from './storage'
import type { Translate } from './options'
import './export.css'

type Output = {
  signed: boolean
  file: File
  url: string
  source: string
  before?: string
  format: string
}
export function ExportPanel({
  project,
  base,
  pending,
  showroom,
  notify,
  t,
}: {
  project: Project
  base: string
  pending: boolean
  showroom?: () => void
  notify: (text: string) => void
  t: Translate
}) {
  const [invite, setInvite] = useState(false)
  function onExport() {
    try {
      if (localStorage.getItem('exportInviteSeen')) return
      localStorage.setItem('exportInviteSeen', '1')
      setInvite(true)
    } catch {
      /* Optional when storage is disabled. */
    }
  }
  const branding = useSignature()
  const { signed } = branding
  const source = project.versions[project.index].image
  const [format, select] = useState('png'),
    [pair, split] = useState(false)
  const before = pair && source !== base ? base : undefined
  const [output, ready] = useState<Output>(),
    [failed, fail] = useState(false)
  const file =
    output?.source === source &&
    output.before === before &&
    output.format === format &&
    output.signed === signed
      ? output.file
      : undefined
  const error = t('Export failed', 'Export impossible')
  useEffect(() => {
    let active = true,
      url = ''
    fail(false)
    exported(source, before, 'image/' + format, signed)
      .then((blob) => {
        if (!active) return
        if (blob.type !== 'image/' + format) throw Error('format')
        url = URL.createObjectURL(blob)
        ready({
          file: new File([blob], 'opencarmods-' + Date.now() + '.' + format, { type: blob.type }),
          url,
          source,
          before,
          format,
          signed,
        })
      })
      .catch(() => {
        if (active) fail(true)
      })
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [source, before, format, signed])
  const share = !!navigator.share && (!file || !!navigator.canShare?.({ files: [file] }))
  return (
    <div className="exportPanel">
      <div className="exportPhoto" aria-busy={!file && !failed}>
        {file ? (
          <img src={output!.url} alt={t('Image to download', 'Image à télécharger')} />
        ) : failed ? (
          <span role="alert">{t('Try a different format.', 'Essayez un autre format.')}</span>
        ) : (
          <LoaderCircle className="rotor" />
        )}
      </div>
      {pending && (
        <small>
          {t(
            'Saved version only. Pending changes have not been rendered.',
            'Version enregistrée uniquement. Les modifications en attente restent à générer.',
          )}
        </small>
      )}
      <div className="exportFormats" role="group" aria-label="Format">
        {['png', 'jpeg', 'webp'].map((f) => (
          <button key={f} aria-pressed={format === f} onClick={() => select(f)}>
            {f.toUpperCase()}
          </button>
        ))}
      </div>
      {source !== base && (
        <label className="exportSplit">
          <span>{t('Before / after split', 'Montage avant / après')}</span>
          <input
            type="checkbox"
            role="switch"
            checked={pair}
            onChange={(e) => split(e.target.checked)}
          />
        </label>
      )}
      <SignatureSwitch t={t} {...branding} />
      <div className="exportActions">
        <button
          className="primary"
          disabled={!file}
          onClick={() => {
            if (file) {
              save(file, file.name)
              onExport()
            }
          }}
        >
          <Download />
          {t('Download image', 'Télécharger')}
        </button>
        {share && (
          <button
            disabled={!file}
            onClick={() =>
              file &&
              navigator
                .share({ files: [file], title: project.title })
                .then(onExport)
                .catch((e) => {
                  if (e.name !== 'AbortError') notify(error)
                })
            }
          >
            <Share2 />
            {t('Share', 'Partager')}
          </button>
        )}
      </div>
      {invite && (
        <div className="exportInvite">
          <a href="https://github.com/elreco/opencarmods" target="_blank" rel="noreferrer">
            {t(
              'Enjoying OpenCarMods? Star it on GitHub ↗',
              'OpenCarMods vous plaît ? Laissez une étoile sur GitHub ↗',
            )}
          </a>
          <button
            className="plain square"
            aria-label={t('Dismiss', 'Masquer')}
            onClick={() => setInvite(false)}
          >
            <X />
          </button>
        </div>
      )}
      {project.index > 0 && !pending && <ClientSheet project={project} t={t} notify={notify} />}
      <div className="exportFiles">
        <button onClick={() => sheet(project, project.index, t).catch(() => notify(error))}>
          <FileImage />
          <span>{t('Download build sheet', 'Fiche de préparation')}</span>
          <small>PNG</small>
          <ChevronRight />
        </button>
        <button
          onClick={() => {
            try {
              save(archive(project), 'project.opencarmods')
            } catch {
              notify(t('Project exceeds 100 MB', 'Projet supérieur à 100 Mo'))
            }
          }}
        >
          <FolderDown />
          <span>{t('Save project file', 'Exporter le projet')}</span>
          <small>.opencarmods</small>
          <ChevronRight />
        </button>
        {showroom && (
          <button onClick={showroom}>
            <Images />
            <span>{t('Showroom & video', 'Showroom et vidéo')}</span>
            <ChevronRight />
          </button>
        )}
      </div>
      <small>
        {t(
          'Project files include original photos, saved versions, references and build details. Share the image to keep your originals private.',
          'Le projet inclut les originaux, les versions, les références et les réglages. Partagez seulement l’image pour garder vos originaux privés.',
        )}
      </small>
    </div>
  )
}

function ClientSheet({
  project,
  t,
  notify,
}: {
  project: Project
  t: Translate
  notify: (message: string) => void
}) {
  const empty = { name: '', contact: '', logo: '' }
  const [shop, setShop] = useState<Workshop>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem('clientBrand') || 'null')
      if (!raw) return { ...empty, name: localStorage.getItem('workshopName') || '' }
      return {
        name: String(raw.name || '').slice(0, 54),
        contact: String(raw.contact || '').slice(0, 60),
        logo:
          typeof raw.logo === 'string' && raw.logo.startsWith('data:image/webp;base64,') ? raw.logo : '',
      }
    } catch {
      return empty
    }
  })
  const [open, show] = useState(false)
  const [busy, wait] = useState(false)
  const [preview, setPreview] = useState<{ blob: Blob; url: string; brand: Workshop; source: Project }>()
  useEffect(() => {
    if (!open) return
    let cancelled = false,
      url = ''
    const timer = setTimeout(() => {
      sheetImage(project, project.index, t, shop)
        .then((blob) => {
          if (cancelled) return
          url = URL.createObjectURL(blob)
          setPreview({ blob, url, brand: shop, source: project })
        })
        .catch(() => {
          if (!cancelled) notify(t('Preview unavailable', 'Aperçu indisponible'))
        })
    }, 240)
    return () => {
      cancelled = true
      clearTimeout(timer)
      if (url) URL.revokeObjectURL(url)
    }
  }, [open, project, shop, t, notify])
  const ready =
    open && !busy && preview?.brand === shop && preview.source === project ? preview : undefined
  return (
    <details
      className="clientSheet"
      onToggle={(e) => {
        show(e.currentTarget.open)
        setPreview(undefined)
      }}
    >
      <summary>
        {t('Client presentation · Before & after', 'Présentation client · Avant / après')}
      </summary>
      <small>
        {t(
          'White-label PNG with the original photo. Your branding is saved on this device when you download.',
          'PNG en marque blanche avec la photo originale. Votre identité est mémorisée sur cet appareil au téléchargement.',
        )}
      </small>
      <label>
        {t('Workshop name (optional)', 'Nom de l’atelier (facultatif)')}
        <input
          maxLength={54}
          value={shop.name}
          onChange={(e) => setShop({ ...shop, name: e.target.value })}
        />
      </label>
      <label>
        {t('Website or phone', 'Site ou téléphone')}
        <input
          maxLength={60}
          value={shop.contact}
          onChange={(e) => setShop({ ...shop, contact: e.target.value })}
        />
      </label>
      <div className="shopTools">
        <label>
          {shop.logo ? t('Replace logo', 'Changer le logo') : t('Add logo', 'Ajouter un logo')}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              wait(true)
              try {
                const logo = await readPhoto(file, 480)
                setShop((prev) => ({ ...prev, logo }))
              } catch {
                notify(t('Choose a PNG, JPEG or WebP logo', 'Choisissez un logo PNG, JPEG ou WebP'))
              } finally {
                wait(false)
              }
            }}
          />
        </label>
        {shop.logo && (
          <button disabled={busy} onClick={() => setShop({ ...shop, logo: '' })}>
            {t('Remove logo', 'Retirer le logo')}
          </button>
        )}
        <button
          disabled={busy}
          onClick={() => {
            setShop(empty)
            try {
              localStorage.removeItem('clientBrand')
              localStorage.removeItem('workshopName')
            } catch {
              notify(t('Could not clear storage', 'Effacement impossible'))
            }
          }}
        >
          {t('Clear branding', 'Effacer la marque')}
        </button>
      </div>
      {ready && (
        <img
          className="sheetSample"
          src={ready.url}
          alt={t('Client sheet preview', 'Aperçu de la fiche client')}
        />
      )}
      <button
        className="wide"
        disabled={!ready}
        onClick={() => {
          if (!ready) return
          try {
            localStorage.setItem('clientBrand', JSON.stringify(shop))
            localStorage.removeItem('workshopName')
          } catch {
            notify(t('Branding not saved on device', 'Identité non mémorisée sur cet appareil'))
          }
          save(ready.blob, 'client-' + project.index + '.png')
        }}
      >
        <FileImage />
        {t('Download client sheet', 'Télécharger la fiche client')} · PNG
      </button>
    </details>
  )
}
