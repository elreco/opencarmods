import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, Search, Box, ArrowLeft, ArrowRight } from 'lucide-react'
import { Choice } from './Choice'
import { money, type Listing } from './catalog'
import { readPhoto } from './images'
import { productSchema } from '../../../packages/core/parts.mjs'
import type { Translate } from './options'
import type { Vehicle } from './storage'
type Row = Listing & { thumbnail?: string; from: boolean; soldOut: boolean }
type Result = { results: Row[]; more: boolean }
export function OnlineParts({
  t,
  category,
  vehicle,
  select,
}: {
  t: Translate
  category: number
  vehicle?: Vehicle
  select: (entry: Listing, failed: boolean) => void
}) {
  const wheels = t('Wheels', 'Jantes')
  const labels = {
    dk: 'DK Performance · ' + wheels,
    rota: 'ROTA · ' + wheels,
    sdm: '3SDM · ' + wheels,
    xuk: 'XUK · ' + t('Bodywork', 'Carrosserie'),
    wrap: 'Covering.fr · ' + t('Wraps', 'Films'),
  }
  type Key = keyof typeof labels
  const [store, setStore] = useState<Key>(category === 13 ? 'wrap' : category > 1 ? 'xuk' : 'dk')
  const [input, change] = useState('')
  const [query, search] = useState({ q: '', page: 1 })
  const [data, setData] = useState<Result>()
  const [error, warn] = useState(false)
  const [opening, open] = useState('')
  const active = useRef<AbortController | null>(null)
  useEffect(() => {
    setData(undefined)
    warn(false)
    const ctrl = new AbortController()
    active.current = ctrl
    fetch('/api/catalog', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ store, ...query }),
      signal: AbortSignal.any([ctrl.signal, AbortSignal.timeout(18000)]),
    })
      .then(async (r) => {
        if (!r.ok) throw Error()
        const value: Result = await r.json()
        for (const row of value.results) row.item = productSchema.parse(row.item)
        if (!ctrl.signal.aborted) setData(value)
      })
      .catch(() => {
        if (!ctrl.signal.aborted) warn(true)
      })
    return () => {
      ctrl.abort()
      active.current?.abort()
    }
  }, [store, query])
  async function choose({ item, image }: Row) {
    if (opening) return
    if (!image) return select({ item }, false)
    const ctrl = new AbortController()
    active.current = ctrl
    open(item.id)
    try {
      const r = await fetch(image, {
        signal: AbortSignal.any([ctrl.signal, AbortSignal.timeout(16000)]),
      })
      if (!r.ok) throw Error()
      const src = await readPhoto(new File([await r.blob()], 'reference'), 1024)
      if (!ctrl.signal.aborted) select({ item, image: src }, false)
    } catch {
      if (!ctrl.signal.aborted) select({ item }, true)
    } finally {
      if (!ctrl.signal.aborted) open('')
    }
  }
  const busy = !data && !error
  const car = [vehicle?.make, vehicle?.model].filter(Boolean).join(' ').trim().slice(0, 72)
  const searchedCar = !!car && query.q === car
  const example = { dk: 'OZ Racing', sdm: '0.66', rota: 'Sprint', wrap: '3M', xuk: 'BMW G82' }[store]
  return (
    <>
      <form
        className="storeQuery"
        onSubmit={(e) => {
          e.preventDefault()
          if (!opening && !busy) search({ q: input.trim(), page: 1 })
        }}
      >
        <Choice
          disabled={!!opening}
          aria-label={t('Store', 'Boutique')}
          value={store}
          onValueChange={(v) => {
            change('')
            setStore(v as Key)
            search({ q: '', page: 1 })
          }}
        >
          {Object.entries(labels).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </Choice>
        <input
          type="search"
          disabled={!!opening}
          maxLength={72}
          aria-label={t('Search store', 'Rechercher en boutique')}
          placeholder={t('Try ', 'Ex. ') + example}
          value={input}
          onChange={(e) => change(e.target.value)}
        />
        <button
          className="primary"
          type="submit"
          disabled={busy || !!opening}
          aria-label={t('Search', 'Rechercher')}
        >
          <Search />
        </button>
      </form>
      <div className="storeScope">
        {car && (
          <button
            type="button"
            disabled={!!opening}
            onClick={() => {
              const q = searchedCar ? '' : car
              change(q)
              search({ q, page: 1 })
            }}
          >
            <Search />
            {searchedCar
              ? t('All products', 'Tous les produits')
              : t('Search for ', 'Rechercher ') + car}
          </button>
        )}
        <small>
          {query.q
            ? t('Search results', 'Résultats de recherche') + ' · ' + query.q
            : t('All vehicles', 'Tous véhicules')}
          {' · '}
          {t(
            'Only search terms go to the store. Fitment is unverified.',
            'Seuls les termes recherchés sont transmis à la boutique. Compatibilité à vérifier.',
          )}
        </small>
      </div>
      {busy ? (
        <div className="storeStatus" role="status">
          <LoaderCircle className="rotor" />
          {t('Loading products…', 'Chargement des produits…')}
        </div>
      ) : error ? (
        <div className="storeStatus" role="alert">
          {t('Store unavailable.', 'Boutique indisponible.')}
          <button onClick={() => search({ ...query })}>{t('Retry', 'Réessayer')}</button>
        </div>
      ) : (
        data && (
          <>
            {!data.results.length && (
              <p role="status">
                {t(
                  'No matching parts on this page. Try another search or store.',
                  'Aucune pièce trouvée sur cette page. Essayez un autre terme ou une autre boutique.',
                )}
              </p>
            )}
            <div className="productGrid">
              {data.results.map((row) => {
                const { item, thumbnail } = row
                return (
                  <article key={item.id}>
                    <button className="productCard" disabled={!!opening} onClick={() => choose(row)}>
                      <div className="productArt">
                        {opening === item.id ? (
                          <LoaderCircle className="rotor" />
                        ) : thumbnail ? (
                          <img
                            alt=""
                            loading="lazy"
                            src={thumbnail}
                            onError={(e) => {
                              e.currentTarget.hidden = true
                            }}
                          />
                        ) : (
                          <Box />
                        )}
                      </div>
                      <small>
                        {[labels[store].split(' · ')[0], item.sku].filter(Boolean).join(' · ')}
                      </small>
                      <b>{item.name}</b>
                      <span>
                        {[
                          item.price !== undefined
                            ? (row.from ? t('From ', 'Dès ') : '') + money(item.price, item.currency, t)
                            : t('Price on request', 'Prix sur demande'),
                          row.soldOut ? t('Out of stock', 'Rupture de stock') : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </button>
                  </article>
                )
              })}
            </div>
            {(query.page > 1 || data.more) && (
              <div className="storeStatus">
                <button
                  disabled={query.page === 1 || !!opening}
                  aria-label={t('Previous page', 'Page précédente')}
                  onClick={() => search({ ...query, page: query.page - 1 })}
                >
                  <ArrowLeft />
                </button>
                <span>Page {query.page}</span>
                <button
                  disabled={!data.more || !!opening}
                  aria-label={t('Next page', 'Page suivante')}
                  onClick={() => search({ ...query, page: query.page + 1 })}
                >
                  <ArrowRight />
                </button>
              </div>
            )}
          </>
        )
      )}
    </>
  )
}
