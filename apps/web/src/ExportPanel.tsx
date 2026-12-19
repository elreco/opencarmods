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
import { sheet } from './garage'
import { exported, save } from './images'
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
  const [shop, setShop] = useState(() => {
    try {
      return localStorage.getItem('workshopName') || ''
    } catch {
      return ''
    }
  })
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
      {project.index > 0 && !pending && (
        <details className="clientSheet">
          <summary>
            {t('Client presentation · Before & after', 'Présentation client · Avant / après')}
          </summary>
          <label>
            {t('Workshop name (optional)', 'Nom de l’atelier (facultatif)')}
            <input maxLength={54} value={shop} onChange={(e) => setShop(e.target.value)} />
          </label>
          <small>
            {t(
              'Includes the original photo and saved changes. Workshop name saved on this device.',
              'Inclut la photo originale et les modifications enregistrées. Nom mémorisé sur cet appareil.',
            )}
          </small>
          <button
            className="wide"
            onClick={() => {
              try {
                localStorage.setItem('workshopName', shop.trim())
              } catch {
                /* Optional */
              }
              void sheet(project, project.index, t, shop.trim()).catch(() => notify(error))
            }}
          >
            <FileImage />
            {t('Download client sheet', 'Télécharger la fiche client')} · PNG
          </button>
        </details>
      )}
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
