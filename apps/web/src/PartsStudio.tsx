import { OnlineParts } from './OnlineParts'
import { useMediaInput, pasteKey } from './useMediaInput'
import { Choice } from './Choice'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  ShoppingBag,
  Heart,
  Check,
  Plus,
  Download,
  ChevronRight,
  CarFront,
  LoaderCircle,
  ImagePlus,
  Trash2,
  Upload,
  Link2,
  ClipboardPaste,
  Box,
} from 'lucide-react'
import { fitment, productSchema, webLink } from '../../../packages/core/parts.mjs'
import {
  localPack,
  lookup,
  parsePack,
  packKey,
  pilot,
  cleanPrice,
  money,
  totals,
  csv,
  compatibility,
  type Listing,
} from './catalog'
import { CarProfile } from './CarProfile'
import { type Product, type Project, uid } from './storage'
import { type Translate, targets } from './options'
import { type Provider } from './ai'
import { readPhoto, save } from './images'
import './parts.css'

export type Section = 'catalog' | 'import' | 'vehicle' | 'list'
const cached = new Map<string, Promise<Listing>>()
function catalogPhoto(item: Product) {
  let pending = cached.get(item.id)
  if (!pending) {
    pending = lookup(item.url, AbortSignal.timeout(18000))
    cached.set(item.id, pending)
    pending.catch(() => cached.delete(item.id))
  }
  return pending
}
function blank(): Product {
  return productSchema.parse({ id: uid(), brand: '', name: 'New part', target: 0 })
}
function productTitle(item: Product) {
  return [item.brand, item.name].filter(Boolean).join(' ')
}
function Preview({ item, image }: { item: Product; image?: string }) {
  return (
    <div className="productArt">
      {image ? (
        <img alt="" src={image} />
      ) : item.color ? (
        <span style={{ backgroundColor: item.color }} />
      ) : (
        <Box />
      )}
    </div>
  )
}

export function PartsStudio({
  t,
  p,
  provider,
  initial,
  category,
  change,
  connect,
  apply,
  notify,
}: {
  t: Translate
  p: Project
  provider: Provider
  initial: Section
  category: number
  change: (patch: Partial<Project>) => void
  connect: () => void
  apply: (entry: Listing) => void
  notify: (msg: string) => void
}) {
  const pane = useRef<HTMLDivElement>(null)
  const [online, setOnline] = useState(false)
  const [section, tab] = useState(initial)
  const [entry, edit] = useState<Listing>()
  const [pack, setPack] = useState(localPack)
  const [images, setImages] = useState<Record<string, string>>({})
  const [query, search] = useState('')
  const [brand, setBrand] = useState('')
  const [group, filter] = useState(category)
  const [diameter, size] = useState('')
  const [finish, setFinish] = useState('')
  const [liked, onlyLiked] = useState(false)
  const [stars, star] = useState<string[]>(() => {
    try {
      const values = JSON.parse(localStorage.getItem('parts.stars') || '[]')
      return Array.isArray(values) ? values : []
    } catch {
      return []
    }
  })
  const photoInput = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState('')
  const [busy, wait] = useState(false)
  const [error, warn] = useState('')
  const active = useRef<AbortController | null>(null)
  const [loaded, done] = useState<Set<string>>(new Set())
  const items = p.shopping ?? []
  const suggestions: Listing[] = []
  for (const part of p.draft?.parts ?? []) {
    if (part.product && !items.some((item) => item.id === part.product?.id))
      suggestions.push({ item: part.product, image: part.image })
  }
  for (const item of p.versions[p.index].products ?? []) {
    if (!items.some((x) => x.id === item.id) && !suggestions.some((x) => x.item.id === item.id))
      suggestions.push({ item })
  }
  const all = [...pilot, ...pack]
  const selected = entry?.item
  useEffect(() => {
    pane.current?.scrollTo(0, 0)
  }, [section, selected?.id])
  const product = selected && items.find((v) => v.id === selected.id)
  const options = targets(t)
  const matches = all.filter(
    (x) =>
      (!group || x.target === group) &&
      (!brand || x.brand === brand) &&
      (!diameter || x.sizes.includes(+diameter)) &&
      (!finish || x.finish === finish) &&
      (!liked || stars.includes(x.id)) &&
      [x.brand, x.name, x.finish, x.sku].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  useEffect(() => () => active.current?.abort(), [])
  // Load only visible, built-in products. Never fetch community URLs automatically.
  const visibleItems = matches.map((item) => item.id).join(' ')
  useEffect(() => {
    if (section !== 'catalog' || online) return
    let current = true
    const queue: Product[] = []
    let running = 0
    function pump() {
      while (current && running < 3 && queue.length) {
        const item = queue.shift()!
        running++
        catalogPhoto(item)
          .then((result) => {
            if (current && result.image) setImages((old) => ({ ...old, [item.id]: result.image! }))
          })
          .catch(() => {})
          .finally(() => {
            running--
            if (current) done((old) => new Set(old).add(item.id))
            pump()
          })
      }
    }
    function enqueue(id?: string) {
      const item = pilot.find((x) => x.id === id)
      if (item && !item.color && !loaded.has(item.id)) queue.push(item)
    }
    if (selected) {
      enqueue(selected.id)
      pump()
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            observer.unobserve(e.target)
            enqueue(e.target.getAttribute('data-product') ?? '')
          }
        pump()
      },
      { rootMargin: '140px' },
    )
    pane.current?.querySelectorAll('[data-product]').forEach((el) => observer.observe(el))
    return () => {
      current = false
      observer.disconnect()
    }
  }, [section, visibleItems, online, selected?.id])
  function move(to: Section) {
    active.current?.abort()
    active.current = null
    wait(false)
    tab(to)
    edit(undefined)
    warn('')
    setUrl('')
  }
  function update(patch: Partial<Product>) {
    if (entry) edit({ ...entry, item: { ...entry.item, ...patch } })
  }
  function reset(next = 0) {
    setOnline(false)
    filter(next)
    search('')
    setBrand('')
    setFinish('')
    size('')
    onlyLiked(false)
  }
  function show(item: Product) {
    const saved = items.find((v) => v.id === item.id)
    edit({
      item: {
        ...item,
        ...saved,
        ...(section === 'catalog' &&
          diameter &&
          item.sizes.includes(+diameter) && { diameter: +diameter }),
      },
      image: p.partPhotos?.[item.id] || images[item.id],
    })
    warn('')
  }
  function saveEntry() {
    if (!entry) return
    const item = productSchema.parse(entry.item)
    const shopping = product ? items.map((v) => (v.id === item.id ? item : v)) : [...items, item]
    const partPhotos = { ...p.partPhotos }
    const image = entry.image ?? images[item.id]
    if (image) partPhotos[item.id] = image
    else delete partPhotos[item.id]
    change({ shopping, partPhotos })
    move('list')
  }
  function remove(id: string) {
    const partPhotos = { ...p.partPhotos }
    delete partPhotos[id]
    change({ shopping: items.filter((v) => v.id !== id), partPhotos })
  }
  function favorite(id: string) {
    const next = stars.includes(id) ? stars.filter((v) => v !== id) : [...stars, id]
    star(next)
    try {
      localStorage.setItem('parts.stars', JSON.stringify(next))
    } catch {
      notify(t('Favorites unavailable', 'Favoris indisponibles'))
    }
  }
  async function importUrl() {
    if (busy || !url.trim()) return
    const link = url.trim()
    if (!webLink.safeParse(link).success) {
      warn(t('Enter a secure HTTPS link.', 'Saisissez un lien HTTPS valide.'))
      return
    }
    const ctrl = new AbortController()
    active.current = ctrl
    wait(true)
    warn('')
    try {
      const data = await lookup(link, AbortSignal.any([ctrl.signal, AbortSignal.timeout(19000)]))
      if (ctrl.signal.aborted) return
      const previous = items.find((i) => i.url === data.item.url)
      if (previous) data.item.id = previous.id
      edit(data)
      if (!data.image)
        warn(
          t(
            'No product image found. Add your own photo.',
            'Photo introuvable. Ajoutez votre propre image.',
          ),
        )
    } catch {
      if (ctrl.signal.aborted) return
      const found = pilot.find((v) => v.url === link)
      if (found) show(found)
      else edit({ item: { ...blank(), name: '', url: link } })
      warn(
        t(
          'Automatic import unavailable. The link is kept. Add a name and a photo or reference.',
          'Import automatique indisponible. Lien conservé. Ajoutez un nom et une photo ou référence.',
        ),
      )
    } finally {
      if (active.current === ctrl) {
        active.current = null
        wait(false)
      }
    }
  }
  async function photo(file?: File) {
    if (!file) return
    const ctrl = new AbortController()
    active.current = ctrl
    wait(true)
    try {
      const image = await readPhoto(file, 1024)
      if (!ctrl.signal.aborted) {
        edit({
          item: selected ?? {
            ...blank(),
            url: url.trim(),
            name: file.name.replace(/\.[^.]*$/, '').slice(0, 120),
          },
          image,
        })
        warn('')
      }
    } catch {
      if (!ctrl.signal.aborted)
        warn(t('Choose an image up to 25 MB.', 'Choisissez une image de 25 Mo maximum.'))
    } finally {
      if (active.current === ctrl) {
        active.current = null
        wait(false)
      }
    }
  }
  async function addPack(file?: File) {
    if (!file) return
    try {
      if (file.size > 500000) throw Error()
      const rows = parsePack(await file.text())
      const next = [...pack.filter((p) => !rows.some((r) => r.id === p.id)), ...rows]
      if (next.length > 200) throw Error()
      localStorage.setItem(packKey, JSON.stringify({ format: packKey, products: next }))
      setPack(next)
      reset()
      move('catalog')
      notify(rows.length + t(' products imported', ' produits importés'))
    } catch {
      warn(
        t(
          'Invalid pack, duplicate ID or storage full.',
          'Catalogue invalide, identifiant en double ou stockage plein.',
        ),
      )
    }
  }
  const car = p.vehicle
  const carName = car
    ? [car.make, car.model, car.generation, car.trim, car.year].filter(Boolean).join(' ')
    : t('Add your vehicle', 'Identifier le véhicule')
  const tabs: Record<Section, string> = {
    catalog: t('Catalog', 'Catalogue'),
    import: t('Import', 'Importer'),
    vehicle: t('Vehicle', 'Véhicule'),
    list: t('Shopping list', 'Liste d’achat'),
  }
  const valid = !!selected && productSchema.safeParse(selected).success
  const artPending = (item: Product) =>
    section === 'catalog' &&
    pilot.some((x) => x.id === item.id) &&
    !item.color &&
    !loaded.has(item.id) &&
    !images[item.id]
  const { dragging, paste } = useMediaInput(
    section === 'import' && !busy,
    photoInput,
    (files) => {
      if (files.length !== 1)
        return warn(t('Add one part photo at a time.', 'Ajoutez une seule photo à la fois.'))
      if (!entry && files[0].name.toLowerCase().endsWith('.json')) return void addPack(files[0])
      void photo(files[0])
    },
    warn,
    t,
  )
  function photoButton() {
    return (
      <label className="fileButton">
        <ImagePlus />
        {entry
          ? t('Upload a part photo', 'Importer une photo de pièce')
          : t('Choose photo', 'Choisir une photo')}
        <input
          type="file"
          ref={photoInput}
          accept="image/*"
          disabled={busy}
          onChange={(e) => {
            void photo(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </label>
    )
  }
  function source(item: Product) {
    return item.url && webLink.safeParse(item.url).success ? (
      <a href={item.url} target="_blank" rel="noreferrer">
        {t('Product page', 'Fiche produit')} <ArrowUpRight />
      </a>
    ) : null
  }
  const linkField = (
    <label>
      {t('Product URL', 'Lien du produit')}
      <input
        type="url"
        inputMode="url"
        autoComplete="url"
        maxLength={1024}
        placeholder="https://…"
        value={selected?.url ?? url}
        onChange={(e) => (selected ? update({ url: e.target.value }) : setUrl(e.target.value))}
      />
    </label>
  )
  return (
    <div className="partsStudio" ref={pane}>
      <div className="partsTabs">
        {(Object.keys(tabs) as Section[]).map((k) => (
          <button
            key={k}
            className={section === k ? 'current' : ''}
            aria-pressed={section === k}
            onClick={() => move(k)}
          >
            {tabs[k]}
            {k === 'list' && <i>{items.length}</i>}
          </button>
        ))}
      </div>
      {section !== 'vehicle' && (
        <button className="profileLink" onClick={() => move('vehicle')}>
          <CarFront />
          <span>{carName}</span>
          <ChevronRight />
        </button>
      )}
      {section === 'catalog' && !entry && (
        <div className="storeSwitch">
          <button
            aria-pressed={!online}
            onClick={() => {
              setOnline(false)
              warn('')
            }}
          >
            {t('My catalog', 'Mon catalogue')}
          </button>
          <button
            aria-pressed={online}
            onClick={() => {
              setOnline(true)
              warn('')
            }}
          >
            {t('Online stores', 'Boutiques en ligne')}
          </button>
        </div>
      )}
      {section === 'catalog' && online && (
        <div className="storeBrowse" hidden={!!entry}>
          <OnlineParts
            category={category}
            vehicle={car}
            t={t}
            select={(value, failed) => {
              edit(value)
              warn(
                failed
                  ? t(
                      'Photo unavailable. Add your own reference.',
                      'Photo indisponible. Ajoutez votre référence.',
                    )
                  : '',
              )
            }}
          />
        </div>
      )}
      {error && <small role="alert">{error}</small>}
      {entry && selected ? (
        <>
          <button className="plain prev" onClick={() => move(section)}>
            <ArrowLeft />
            {tabs[section]}
          </button>
          <div className="productEditor">
            <div className="productAside">
              <Preview item={selected} image={entry.image ?? images[selected.id]} />
              {artPending(selected) && (
                <small role="status">{t('Loading reference…', 'Chargement de la référence…')}</small>
              )}
              {photoButton()}
              {source(selected)}
              <div className="fitNote" data-fit={fitment(selected, car)}>
                <b>{compatibility(selected, car, t)}</b>
                {pilot.some((x) => x.id === selected.id && x.brand === 'Maxton Design') && (
                  <span>
                    {selected.id === 'mx-golf8'
                      ? 'Golf Mk8 · GTI / GTE / GTD / R-Line · 2019–2024'
                      : 'Golf Mk8 Facelift · GTI / GTE / R-Line · 2024+'}
                  </span>
                )}
                <span>
                  {t(
                    'Visual estimate. Verify the exact part, measurements and price with the seller.',
                    'Simulation visuelle. Confirmez référence, dimensions et tarif auprès du vendeur.',
                  )}
                </span>
              </div>
            </div>
            <div className="fields">
              <label>
                {t('Brand', 'Marque')}
                <input
                  maxLength={64}
                  value={selected.brand}
                  onChange={(e) => update({ brand: e.target.value })}
                />
              </label>
              <label>
                {t('Reference / SKU', 'Référence / SKU')}
                <input
                  maxLength={90}
                  value={selected.sku}
                  onChange={(e) => update({ sku: e.target.value })}
                />
              </label>
              <label className="span">
                {t('Product name', 'Nom du produit')}
                <input
                  maxLength={160}
                  value={selected.name}
                  onChange={(e) => update({ name: e.target.value })}
                />
              </label>
              <label>
                {t('Location', 'Emplacement')}
                <Choice
                  value={selected.target}
                  onValueChange={(choice) => update({ target: +choice, diameter: undefined })}
                >
                  {options.map((v, i) => (
                    <option key={i} value={i}>
                      {v}
                    </option>
                  ))}
                </Choice>
              </label>
              <label>
                {t('Finish', 'Finition')}
                <input
                  maxLength={80}
                  value={selected.finish}
                  onChange={(e) => update({ finish: e.target.value })}
                />
              </label>
              {selected.target === 1 && (
                <label>
                  {t('Diameter', 'Diamètre')}
                  <Choice
                    value={selected.diameter ?? ''}
                    onValueChange={(choice) => update({ diameter: +choice || undefined })}
                  >
                    <option value="">{t('As pictured', 'Comme sur la photo')}</option>
                    {(selected.sizes.length
                      ? selected.sizes
                      : Array.from({ length: 23 }, (_, i) => 10 + i)
                    ).map((n) => (
                      <option key={n} value={n}>
                        {n}″
                      </option>
                    ))}
                  </Choice>
                </label>
              )}
              <label>
                {t('Quantity', 'Quantité')}
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={selected.quantity}
                  onChange={(e) => update({ quantity: +e.target.value })}
                />
              </label>
              <label>
                {t('Unit price', 'Prix unitaire')}
                <input
                  type="number"
                  min={0}
                  step=".01"
                  placeholder="—"
                  value={selected.price ?? ''}
                  onChange={(e) => update({ price: cleanPrice(e.target.value) })}
                />
              </label>
              <label>
                {t('Currency', 'Devise')}
                <Choice
                  value={selected.currency}
                  onValueChange={(choice) => update({ currency: choice as Product['currency'] })}
                >
                  {productSchema.shape.currency.unwrap().options.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </Choice>
              </label>
              <div className="span">{linkField}</div>
            </div>
          </div>
          <small>
            {t(
              'Trying a part replaces other choices for this location in your draft. Save it separately to include it in your budget.',
              'L’essai remplace les choix du même emplacement dans votre brouillon. Ajoutez la pièce séparément à la liste pour la chiffrer.',
            )}
          </small>
          <div className="shopActions">
            <button disabled={!valid || busy || (!product && items.length >= 200)} onClick={saveEntry}>
              <ShoppingBag />
              {product ? t('Update list', 'Mettre à jour') : t('Add to list', 'Ajouter à la liste')}
            </button>
            <button
              className="primary"
              disabled={!valid || busy || artPending(selected)}
              onClick={() =>
                apply({ item: productSchema.parse(selected), image: entry.image ?? images[selected.id] })
              }
            >
              <Check />
              {t('Try on my car', 'Essayer sur ma voiture')}
            </button>
          </div>
        </>
      ) : section === 'vehicle' ? (
        <CarProfile
          t={t}
          vehicle={car}
          provider={provider}
          src={p.versions[p.index].image}
          connect={connect}
          save={(vehicle, analyzed) => {
            change({
              vehicle,
              protectedIndex: analyzed ? p.index : vehicle ? p.protectedIndex : undefined,
            })
            move('catalog')
          }}
        />
      ) : section === 'import' ? (
        <>
          <div className={'partImport' + (dragging ? ' isDragging' : '')}>
            <form
              className="importPanel"
              onSubmit={(e) => {
                e.preventDefault()
                void importUrl()
              }}
            >
              <b>
                <Link2 />
                {t('Product link', 'Lien produit')}
              </b>
              <small>
                {t(
                  'Auto-fill from Enkei, OZ Racing or Maxton Design. Other links open an editable card.',
                  'Enkei, OZ Racing et Maxton Design préremplissent la fiche. Pour les autres sites, complétez-la vous-même.',
                )}
              </small>
              <div className="partLink">
                {linkField}
                <button type="submit" className="primary" disabled={busy || !url.trim()}>
                  {busy ? <LoaderCircle className="rotor" /> : <Plus />}
                  {t('Import link', 'Importer le lien')}
                </button>
              </div>
            </form>
            <div className="partDrop">
              <ImagePlus />
              <b>
                {dragging
                  ? t('Drop to import', 'Déposer pour importer')
                  : t('Drop a part photo here', 'Déposez une photo de pièce ici')}
              </b>
              <small>
                {t('Up to 25 MB · Paste with ', '25 Mo max · Coller avec ')}
                {pasteKey} + V
              </small>
              <div>
                {photoButton()}
                <button type="button" disabled={busy} onClick={paste}>
                  <ClipboardPaste />
                  {t('Paste', 'Coller')}
                </button>
              </div>
            </div>
          </div>
          <button
            className="manualPart"
            disabled={busy}
            onClick={() => edit({ item: { ...blank(), name: '', url: url.trim() } })}
          >
            <Plus />
            {t('Enter manually', 'Saisie manuelle')}
          </button>
          <details>
            <summary>{t('Community catalogs', 'Catalogues communautaires')}</summary>
            <p>
              {t(
                'Load a local JSON catalog. Products with the same ID are updated. No automatic photo downloads.',
                'Chargez un catalogue JSON local. Les références du même identifiant sont mises à jour. Aucun téléchargement automatique de photo.',
              )}
            </p>
            <label className="fileButton">
              <Upload />
              {t('Load catalog', 'Charger un catalogue')}
              <input
                type="file"
                accept=".json"
                onChange={(e) => {
                  void addPack(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
            <button
              onClick={() =>
                save(
                  new Blob(
                    [
                      JSON.stringify(
                        {
                          format: packKey,
                          products: pack.length
                            ? pack
                            : [
                                {
                                  id: 'my-rim',
                                  name: 'Example',
                                  brand: 'Demo',
                                  target: 1,
                                  quantity: 4,
                                  sizes: [17, 18],
                                },
                              ],
                        },
                        null,
                        2,
                      ),
                    ],
                    { type: 'application/json' },
                  ),
                  'parts.json',
                )
              }
            >
              <Download />
              {pack.length
                ? t('Export catalog', 'Exporter le catalogue')
                : t('Example JSON', 'Exemple JSON')}
            </button>
            {pack.length > 0 && (
              <button
                onClick={() => {
                  localStorage.removeItem(packKey)
                  setPack([])
                  reset()
                }}
              >
                {t('Unload local catalog', 'Décharger le catalogue local')}
              </button>
            )}
          </details>
        </>
      ) : section === 'list' ? (
        <>
          {!!suggestions.length && (
            <div className="buildSuggestions">
              <small>{t('From this version and draft', 'Dans cette version et le brouillon')}</small>
              {suggestions.map(({ item, image }) => (
                <button key={item.id} onClick={() => edit({ item, image })}>
                  <Plus />
                  {productTitle(item)}
                </button>
              ))}
            </div>
          )}
          {items.length > 0 ? (
            <>
              <div className="budgetTotal">
                <div>
                  <small>{t('Estimated parts budget', 'Budget estimé des pièces')}</small>
                  <strong>{totals(items, t)}</strong>
                </div>
                <button onClick={() => save(csv(items, car, t), 'opencarmods-parts.csv')}>
                  <Download /> CSV
                </button>
              </div>
              <small>
                {t(
                  'Excludes shipping and installation. Prices are editable per unit. Unknown prices are excluded. This list is independent of your draft.',
                  'Hors livraison et pose. Prix unitaires modifiables. Les prix inconnus sont exclus. Cette liste est indépendante du brouillon.',
                )}
              </small>
              {items.map((item) => (
                <div className="budgetLine" key={item.id}>
                  <button className="plain" onClick={() => show(item)}>
                    <Preview item={item} image={p.partPhotos?.[item.id] ?? images[item.id]} />
                    <div>
                      <b>{productTitle(item)}</b>
                      <small>
                        {[item.sku, item.finish, item.diameter && item.diameter + '″']
                          .filter(Boolean)
                          .join(' · ')}
                      </small>
                      <small>{compatibility(item, car, t)}</small>
                    </div>
                  </button>
                  <div>
                    <b>
                      {item.price === undefined
                        ? t('No price', 'Sans prix')
                        : money((Math.round(item.price * 100) * item.quantity) / 100, item.currency, t)}
                    </b>
                    <small>× {item.quantity}</small>
                    {source(item)}
                  </div>
                  <button
                    className="plain square"
                    aria-label={t('Remove ', 'Retirer ') + item.name}
                    data-tip={t('Remove ', 'Retirer ') + item.name}
                    onClick={() => remove(item.id)}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
            </>
          ) : (
            <p>
              {t(
                'Your list is empty. Choose a product and add it to your list to estimate the build.',
                'Votre liste est vide. Choisissez une pièce et ajoutez-la pour chiffrer votre projet.',
              )}
            </p>
          )}
          <button
            onClick={() => {
              reset()
              move('catalog')
            }}
          >
            <Plus />
            {t('Browse parts', 'Parcourir les pièces')}
          </button>
        </>
      ) : online ? null : (
        <>
          <div className="shopFilters">
            <input
              type="search"
              aria-label={t('Search catalog', 'Rechercher au catalogue')}
              placeholder={t('Search by name or reference', 'Nom ou référence')}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <Choice
              aria-label={t('Category', 'Catégorie')}
              value={group}
              onValueChange={(choice) => {
                filter(+choice)
                setBrand('')
                setFinish('')
                size('')
              }}
            >
              <option value={0}>{t('All parts', 'Toutes les pièces')}</option>
              {[...new Set(all.map((v) => v.target))].filter(Boolean).map((n) => (
                <option key={n} value={n}>
                  {n === 13 ? t('Wraps', 'Coverings') : options[n]}
                </option>
              ))}
            </Choice>
            <Choice
              aria-label={t('Brand', 'Marque')}
              value={brand}
              onValueChange={(choice) => setBrand(choice)}
            >
              <option value="">{t('All brands', 'Toutes les marques')}</option>
              {[...new Set(all.filter((v) => !group || v.target === group).map((v) => v.brand))]
                .filter(Boolean)
                .map((n) => (
                  <option key={n}>{n}</option>
                ))}
            </Choice>
            <button
              aria-label={t('Favorites', 'Favoris')}
              data-tip={t('Favorites', 'Favoris')}
              className={liked ? 'sel' : ''}
              aria-pressed={liked}
              onClick={() => onlyLiked(!liked)}
            >
              <Heart fill={liked ? 'currentColor' : 'none'} />
            </button>
          </div>
          <div className="shopMeta">
            <b>
              {matches.length} {t('results', 'résultats')}
            </b>
            {(group === 1 || !group) && (
              <Choice
                aria-label={t('Filter diameter', 'Filtrer le diamètre')}
                value={diameter}
                onValueChange={(choice) => size(choice)}
              >
                <option value="">{t('Diameter', 'Diamètre')}</option>
                {[...new Set(all.flatMap((v) => v.sizes))]
                  .sort((a, b) => a - b)
                  .map((n) => (
                    <option key={n} value={n}>
                      {n}″
                    </option>
                  ))}
              </Choice>
            )}
            <Choice
              aria-label={t('Filter finish', 'Filtrer la finition')}
              value={finish}
              onValueChange={(choice) => setFinish(choice)}
            >
              <option value="">{t('All finishes', 'Toutes finitions')}</option>
              {[...new Set(all.filter((v) => !group || v.target === group).map((v) => v.finish))]
                .filter(Boolean)
                .map((n) => (
                  <option key={n}>{n}</option>
                ))}
            </Choice>
            <button className="plain" onClick={() => reset()}>
              {t('Clear filters', 'Effacer les filtres')}
            </button>
          </div>
          <div className="productGrid">
            {matches.map((item) => (
              <article key={item.id}>
                <button className="productCard" data-product={item.id} onClick={() => show(item)}>
                  <Preview item={item} image={images[item.id]} />
                  {artPending(item) && <LoaderCircle className="rotor" />}
                  <small>
                    {item.brand} {item.sku && ' · ' + item.sku}
                  </small>
                  <b>{item.name}</b>
                  <span>
                    {[
                      item.finish,
                      item.sizes.length ? item.sizes.join(' / ') + '″' : '',
                      item.price !== undefined ? money(item.price, item.currency, t) : '',
                    ]
                      .filter(Boolean)
                      .join(' · ') || options[item.target]}
                  </span>
                  {fitment(item, car) !== 'unknown' && (
                    <small data-fit={fitment(item, car)}>{compatibility(item, car, t)}</small>
                  )}
                </button>
                <button
                  className="starPart"
                  aria-pressed={stars.includes(item.id)}
                  aria-label={t('Favorite ', 'Favori ') + item.name}
                  onClick={() => favorite(item.id)}
                >
                  <Heart fill={stars.includes(item.id) ? 'currentColor' : 'none'} />
                </button>
              </article>
            ))}
          </div>
          {!matches.length && (
            <p>
              {t(
                'No matching parts. Try other filters or import a product.',
                'Aucun résultat. Changez les filtres ou importez une pièce.',
              )}
            </p>
          )}
          <small>
            {t(
              'Independent catalog · Illustrative swatches. Check finish, size, price and availability with each seller.',
              'Catalogue indépendant · Teintes indicatives. Vérifiez finition, dimensions, prix et disponibilité auprès du vendeur.',
            )}
          </small>
        </>
      )}
    </div>
  )
}
