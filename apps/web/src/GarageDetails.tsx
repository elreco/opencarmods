import { switchVersion } from './views'
import { cabinBuild } from './interior'
import { useState } from 'react'
import { Heart, Copy, Trash2, ArrowLeft, Download, Check, Plus } from 'lucide-react'
import { type Project } from './storage'
import { replay, sheet, snapshot } from './garage'
import { type Build, type Translate, selections } from './options'

export function GarageDetails({
  p,
  t,
  go,
  change,
  back,
  notify,
}: {
  p: Project
  t: Translate
  go: (v: Project) => void
  change: (v: Project) => void
  back: () => void
  notify: (v: string) => void
}) {
  const [picks, pick] = useState<number[]>([p.index])
  const [compare, toggle] = useState(false)
  const [name, rename] = useState(p.draft?.style ?? '')
  const [favorites, filter] = useState(false)
  const [focus, show] = useState(p.index)
  const v = p.versions[focus]
  const configs = p.configurations ?? []
  const current = p.draft && selections(p.draft, t)
  const cfg = (configurations: Project['configurations']) =>
    change({ ...p, configurations, updated: Date.now() })
  function open(index: number, build?: Build) {
    if (build && cabinBuild(build) !== !!p.interior) {
      notify(t('Change the photo type first.', 'Changez d’abord le type de photo.'))
      return
    }
    const target = switchVersion(p, index)
    if (
      target.draft &&
      selections(target.draft, t).length &&
      build &&
      !confirm(t('Replace the current draft?', 'Remplacer le brouillon actuel ?'))
    )
      return
    go({
      ...target,
      draft: build ? { ...build, lines: [] } : target.draft,
      updated: Date.now(),
    })
  }
  function original() {
    const { build, gap } = replay(p, focus)
    open(0, build)
    if (gap)
      notify(
        t(
          'Only available settings were restored. Check your draft.',
          'Seuls les réglages disponibles ont été repris. Vérifiez le brouillon.',
        ),
      )
  }
  return (
    <div className="garageDetails">
      <div className="garageTools">
        <button onClick={back}>
          <ArrowLeft />
          {t('All cars', 'Collection')}
        </button>
        <strong>{p.title}</strong>
        <button className="plain" aria-pressed={favorites} onClick={() => filter(!favorites)}>
          <Heart fill={favorites ? 'currentColor' : 'none'} />
          {t('Favorites', 'Favoris')}
        </button>
      </div>
      {compare ? (
        <div className="resultsGrid">
          {picks.map((i) => (
            <button
              key={i}
              onClick={() => {
                show(i)
                toggle(false)
              }}
            >
              <img src={p.versions[i].image} alt="" />
              <strong>{p.versions[i].name}</strong>
            </button>
          ))}
        </div>
      ) : (
        <div className="garageHero">
          <img src={v.image} alt="" />
          <div>
            <h3>{v.name}</h3>
            {v.sourceIndex !== undefined && p.versions[v.sourceIndex] && (
              <small>{t('From ', 'Depuis ') + p.versions[v.sourceIndex].name}</small>
            )}
            {v.recipe && (
              <small>
                {selections(v.recipe, t)
                  .map((x) => x.description)
                  .join(' / ')}
              </small>
            )}
            {v.timing && (
              <small>
                {v.timing.model} · {v.timing.seconds} s
              </small>
            )}
            <button className="primary" onClick={() => open(focus)}>
              {t('Open in studio', 'Ouvrir dans le studio')}
            </button>
            {v.recipe && (
              <button onClick={original}>{t('Rebuild from original', 'Repartir de l’original')}</button>
            )}
            <button
              onClick={() =>
                sheet(p, focus, t).catch(() => notify(t('Export failed', 'Export impossible')))
              }
            >
              <Download />
              {t('Build sheet', 'Fiche de préparation')}
            </button>
          </div>
        </div>
      )}
      <div className="garageTools">
        <b>{t('Version history', 'Historique')}</b>
        <button disabled={picks.length < 2 && !compare} onClick={() => toggle(!compare)}>
          {compare ? t('Done', 'Terminer') : t('Compare ', 'Comparer ') + picks.length + ' / 4'}
        </button>
      </div>
      <div className="timeline">
        {p.versions.map((item, i) =>
          favorites && !item.favorite ? null : (
            <article key={i}>
              <button
                className="versionThumb"
                aria-pressed={focus === i}
                onClick={() => {
                  show(i)
                  toggle(false)
                }}
              >
                <img src={item.image} alt="" />
                <span>{item.name}</span>
              </button>
              <div className="garageTools">
                <button
                  aria-label={t('Favorite version', 'Version favorite')}
                  data-tip={t('Favorite version', 'Version favorite')}
                  aria-pressed={!!item.favorite}
                  onClick={() =>
                    change({
                      ...p,
                      versions: p.versions.map((x, j) =>
                        i === j ? { ...x, favorite: !x.favorite } : x,
                      ),
                    })
                  }
                >
                  <Heart fill={item.favorite ? 'currentColor' : 'none'} />
                </button>
                <button
                  aria-label={t('Include in comparison', 'Ajouter au comparatif')}
                  data-tip={t('Include in comparison', 'Ajouter au comparatif')}
                  aria-pressed={picks.includes(i)}
                  disabled={!picks.includes(i) && picks.length >= 4}
                  onClick={() => {
                    const next = picks.includes(i) ? picks.filter((x) => x !== i) : [...picks, i]
                    pick(next)
                    if (next.length < 2) toggle(false)
                  }}
                >
                  <Check />
                </button>
              </div>
            </article>
          ),
        )}
        {favorites && !p.versions.some((x) => x.favorite) && (
          <small>{t('No favorites yet.', 'Aucun favori.')}</small>
        )}
      </div>
      <b>{t('Saved configurations', 'Configurations enregistrées')}</b>
      {p.draft && !!current?.length ? (
        <div className="labActions">
          <input
            value={name}
            onChange={(e) => rename(e.target.value)}
            placeholder={t('Configuration name', 'Nom de la configuration')}
            maxLength={64}
          />
          <button
            disabled={!name.trim() || configs.length >= 32}
            onClick={() => {
              cfg([...configs, { name: name.trim(), source: p.index, build: snapshot(p.draft!) }])
              rename('')
            }}
          >
            <Plus />
            {t('Save draft', 'Garder le brouillon')}
          </button>
        </div>
      ) : (
        <small>
          {t(
            'Add changes in the studio to save an editable configuration without rendering.',
            'Choisissez des modifications pour enregistrer un brouillon sans lancer de rendu.',
          )}
        </small>
      )}
      {configs.map((c, i) => (
        <div className="garageTools" key={i}>
          <button
            className="config"
            data-tip={c.name}
            onClick={() => open(p.versions[c.source] ? c.source : 0, c.build)}
          >
            {c.name}
          </button>
          <button
            aria-label={t('Duplicate settings', 'Dupliquer les réglages')}
            data-tip={t('Duplicate settings', 'Dupliquer les réglages')}
            disabled={configs.length >= 32}
            onClick={() => cfg([...configs, { ...c, name: c.name.slice(0, 56) + t(' copy', ' copie') }])}
          >
            <Copy />
          </button>
          <button
            aria-label={t('Delete settings', 'Supprimer les réglages')}
            data-tip={t('Delete settings', 'Supprimer les réglages')}
            onClick={() => {
              if (confirm(t('Delete this configuration?', 'Supprimer cette configuration ?')))
                cfg(configs.filter((_, k) => k !== i))
            }}
          >
            <Trash2 />
          </button>
        </div>
      ))}
    </div>
  )
}
