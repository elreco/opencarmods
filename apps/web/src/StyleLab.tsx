import { cabinBuild, cabinStyles } from './interior'
import { useState, useRef } from 'react'
import { ArrowUpRight, Download, Upload, Plus, Trash2, ArrowRight } from 'lucide-react'
import { builtins, contributed, recommend, fromStyle, personal, styleKey, type Style } from './styles'
import { pack, preset } from '../../../packages/core/styles.mjs'
import { selections, type Build } from './options'
import { resize, save } from './images'
import { Tile } from './Tile'
import { Inspiration } from './Inspiration'
import { Explore } from './Explore'
import type { ComponentProps } from 'react'
export type Mode = 'looks' | 'inspiration' | 'explore' | 'community'
export function StyleLab({
  mode,
  tab,
  apply,
  draft,
  ...props
}: ComponentProps<typeof Explore> & {
  mode: Mode
  tab: (mode: Mode) => void
  apply: (value: Build) => void
  draft: Build
}) {
  const { t, p, busy } = props
  const [saved, store] = useState(personal)
  const [name, rename] = useState('')
  const [notice, notify] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const src = p.versions[p.index].image
  const pick = recommend(p.vehicle, t)
  const labels = {
    looks: t('Styles', 'Styles'),
    inspiration: 'Inspiration',
    explore: t('Explore', 'Explorer'),
    community: t('Community', 'Communauté'),
  }
  const hasMods = Object.keys(draft.mods).length > 0
  function persist(styles: Style[]) {
    try {
      if (styles.length)
        localStorage.setItem(styleKey, JSON.stringify(pack.parse({ format: styleKey, styles })))
      else localStorage.removeItem(styleKey)
      store(styles)
      notify(t('Library updated', 'Bibliothèque mise à jour'))
    } catch {
      notify(t('Storage full or more than 24 styles.', 'Stockage plein ou plus de 24 styles.'))
    }
  }
  async function load(f?: File) {
    if (!f) return
    try {
      if (f.size > 2000000) throw Error()
      const parsed = pack.parse(JSON.parse(await f.text()))
      persist([...parsed.styles, ...saved])
    } catch {
      notify(
        t(
          'Invalid pack. Use a styles JSON file under 2 MB.',
          'Fichier invalide. Choisissez un JSON de styles de moins de 2 Mo.',
        ),
      )
    }
  }
  async function capture() {
    try {
      const thumbnail = (await resize(src, 400)).toDataURL('image/webp', 0.84)
      persist([
        preset.parse({ name, mods: draft.mods, refinements: draft.refinements, thumbnail }),
        ...saved,
      ])
      rename('')
    } catch {
      notify(t('Unable to save style', 'Enregistrement impossible'))
    }
  }
  const captions = [
    t('Subtle sport trim', 'Sport discret'),
    t('Aero and racing wheels', 'Aéro et jantes racing'),
    t('Low and flush', 'Rabaissée, déport large'),
    t('Japanese street style', 'Sport japonaise'),
    t('Satin black finish', 'Noir satiné'),
    t('Gravel and graphics', 'Terre et livrée'),
    t('Pearl and polished rims', 'Nacré et jantes polies'),
    t('Classic lines, modern details', 'Rétro modernisé'),
    t('Neon and wide arches', 'Néons et ailes larges'),
  ]
  function card(s: Style, i: number, custom = false) {
    const desc = selections(fromStyle(s), t)
      .map((x) => x.description)
      .join(' · ')
    return (
      <article key={i}>
        <button className="look" data-tip={desc} onClick={() => apply(fromStyle(s))}>
          <Tile style={s} />
          <strong>
            {s.name}
            <ArrowRight />
          </strong>
          <small>{s.author || (mode === 'looks' && !p.interior ? captions[i] : desc)}</small>
          {mode === 'looks' && !p.interior && p.vehicle && pick.indices.includes(i) && (
            <em>{t('Suggested', 'Suggéré')}</em>
          )}
        </button>
        {mode === 'community' && (
          <div className="lookOps">
            <button
              aria-label={t('Export style', 'Exporter le style')}
              data-tip={t('Export style', 'Exporter le style')}
              onClick={() =>
                save(
                  new Blob([JSON.stringify({ format: styleKey, styles: [s] }, null, 2)], {
                    type: 'application/json',
                  }),
                  'opencarmods-style.json',
                )
              }
            >
              <Download />
            </button>
            {custom && (
              <button
                aria-label={t('Remove style', 'Retirer le style')}
                data-tip={t('Remove style', 'Retirer le style')}
                onClick={() => persist(saved.filter((x) => x !== s))}
              >
                <Trash2 />
              </button>
            )}
          </div>
        )}
      </article>
    )
  }
  return (
    <div className="lab">
      <div className="labTabs">
        {(Object.keys(labels) as Mode[]).map((k) => (
          <button
            key={k}
            disabled={busy}
            aria-pressed={mode === k}
            onClick={() => {
              notify('')
              tab(k)
            }}
          >
            {labels[k]}
          </button>
        ))}
      </div>
      {mode === 'looks' && (
        <>
          {!p.interior && p.vehicle && (
            <strong>
              {p.vehicle.make} {p.vehicle.model} · {pick.reason}
            </strong>
          )}
          <p>
            {t(
              'A style replaces your draft. With Auto on, your connected model renders it after a pause and may charge credits.',
              'Le style remplace le brouillon. En mode Auto, le modèle connecté lance le rendu après une pause et peut facturer des crédits.',
            )}
          </p>
          <div className="lookGrid">
            {(p.interior ? cabinStyles : builtins).map((s, i) => card(s, i))}
          </div>
        </>
      )}
      {mode === 'inspiration' && (
        <Inspiration interior={!!p.interior} draft={draft} src={src} t={t} apply={apply} />
      )}
      {mode === 'explore' && <Explore {...props} />}
      {mode === 'community' && (
        <>
          <div className="labActions">
            <button onClick={() => file.current?.click()}>
              <Upload />
              {t('Import styles', 'Importer des styles')}
            </button>
            <a
              href="https://github.com/elreco/opencarmods/tree/main/apps/web/src/community"
              target="_blank"
              rel="noreferrer"
            >
              GitHub <ArrowUpRight />
            </a>
          </div>
          <input
            hidden
            ref={file}
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              void load(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          {notice && <p role="status">{notice}</p>}
          <small>
            {t(
              'A style replaces your draft. With Auto on, your connected model renders it after a pause and may charge credits.',
              'Le style remplace le brouillon. En mode Auto, le modèle connecté lance le rendu après une pause et peut facturer des crédits.',
            )}
          </small>
          <div className="lookGrid">
            {!p.interior && contributed.map((s, i) => card(s, i))}
            {saved.map(
              (s, i) => cabinBuild(s) === !!p.interior && card(s, i + contributed.length, true),
            )}
          </div>
          <b>{t('Save the current settings', 'Sauvegarder les réglages actuels')}</b>
          {hasMods ? (
            <>
              <small>
                {t(
                  'Includes a thumbnail of the current photo, settings and details. Part and inspiration photos are excluded. Check privacy before sharing.',
                  'Inclut une miniature de la photo actuelle, les réglages et les précisions. Photos de pièces et d’inspiration exclues. Vérifiez la miniature avant partage.',
                )}
              </small>
              <div className="labActions">
                <input
                  value={name}
                  onChange={(e) => rename(e.target.value)}
                  maxLength={48}
                  placeholder={t('Style name', 'Nom du style')}
                />
                <button className="primary" onClick={capture} disabled={!name.trim()}>
                  <Plus />
                  {t('Save style', 'Enregistrer')}
                </button>
              </div>
            </>
          ) : (
            <small>
              {t(
                'Choose paint, wheels or another setting first.',
                'Choisissez d’abord une teinte, des jantes ou un autre réglage.',
              )}
            </small>
          )}
        </>
      )}
    </div>
  )
}
