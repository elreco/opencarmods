import { Check, Download, FileText, RotateCcw, Trash2, Wallpaper } from 'lucide-react'
import { replay } from './garage'
import { controls, partName, selections, targets, type Translate } from './options'
import type { Project } from './storage'

type Actions = {
  scene?: () => void
  download: () => void
  sheet: () => void
  remove: () => void
  rebuild?: () => void
  locked: boolean
}
export function VersionInfo({
  p,
  t,
  actions,
  select,
}: {
  p: Project
  t: Translate
  actions: Actions
  select: (index: number) => void
}) {
  const active = p.versions[p.index]
  const { build, gap } = replay(p, p.index)
  const labels = controls(t)
  const rows = selections(build, t).filter((x) => x.index !== 7)
  return (
    <>
      <p>
        {p.versions.length === 1
          ? t(
              'Only the original photo so far. Save a render to add a version.',
              'Seule la photo originale est disponible. Enregistrez un rendu pour ajouter une version.',
            )
          : t(
              'Choose a photo to use as your starting point.',
              'Choisissez la photo qui servira de base aux prochaines modifications.',
            )}
      </p>
      <div className="versionLayout">
        <div className="versionChoices">
          {p.versions.map((v, i) => (
            <button
              key={i}
              ref={i === p.index ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
              aria-pressed={i === p.index}
              onClick={() => select(i)}
              disabled={actions.locked}
            >
              <img src={v.image} loading="lazy" alt="" />
              <span>
                <small>
                  {i === p.index ? t('Current', 'Active') : t('Version', 'Version')} · {i + 1}
                </small>
                {i ? v.name : 'Original'}
              </span>
              {i === p.index && <Check />}
            </button>
          ))}
        </div>
        <section className="versionDetail">
          <div className="versionData">
            <strong>
              {t('On this version', 'Sur cette version')} · {p.index + 1}
            </strong>
            {active.timing && (
              <small>
                {active.timing.model} · {Math.round(active.timing.seconds)} s
              </small>
            )}
            {rows.map(({ index, hex, description }) => (
              <div key={index}>
                <span>{index === 8 ? 'Inspiration' : labels[index].name}</span>
                <b>
                  {hex && <i style={{ background: hex }} />}
                  {description}
                </b>
              </div>
            ))}
            {build.parts.map((part, i) => (
              <div key={i}>
                {part.image && <img src={part.image} alt="" />}
                <span>{targets(t)[part.target]}</span>
                <b>{partName(part, t)}</b>
              </div>
            ))}
            {build.refinements && <p>{build.refinements}</p>}
            {active.image.startsWith('/') && p.index > 0 && (
              <small>
                {t(
                  'Demo photo · No recorded edits',
                  'Photo de démonstration · Aucune modification enregistrée',
                )}
              </small>
            )}
            {gap && !active.image.startsWith('/') && (
              <small>
                {t(
                  'Some steps have no saved settings.',
                  'Certaines étapes n’ont pas de réglages enregistrés.',
                )}
              </small>
            )}
            {!p.index && (
              <small>{t('Original photo · No edits', 'Photo originale · Aucune modification')}</small>
            )}
          </div>
          <div className="versionTools">
            {actions.scene && (
              <button disabled={actions.locked} onClick={actions.scene}>
                <Wallpaper />
                {t('Change background', 'Changer le décor')}
              </button>
            )}
            <button onClick={actions.download}>
              <Download />
              {t('Download PNG', 'Télécharger le PNG')}
            </button>
            <button disabled={actions.locked} onClick={actions.sheet}>
              <FileText />
              {t('Build sheet', 'Fiche de préparation')}
            </button>
            {actions.rebuild && (
              <button disabled={actions.locked} onClick={actions.rebuild}>
                <RotateCcw />
                {t('Rebuild from original', 'Repartir de l’original')}
              </button>
            )}
          </div>
          {p.index > 0 && (
            <button className="plain deleteActive" onClick={actions.remove} disabled={actions.locked}>
              <Trash2 />
              {t('Delete this version', 'Supprimer cette version')}
            </button>
          )}
        </section>
      </div>{' '}
    </>
  )
}
