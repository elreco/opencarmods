import {
  products,
  productSchema,
  packSchema,
  budget,
  fitment,
  vehicleSchema,
} from '../../../packages/core/parts.mjs'
import { identify, visionModels } from '../../../packages/core/identify.mjs'
import type { Product, Vehicle } from './storage'
import { keys, claudeRouter, claudeModelID, models } from './ai'
import { resize, readPhoto } from './images'
import type { Translate } from './options'

export const pilot: Product[] = products
export const blankVehicle: Vehicle = { make: '', model: '', generation: '', trim: '', year: '' }
export const packKey = 'opencarmods.parts.v1'
export function parsePack(raw: string): Product[] {
  const parsed = packSchema.parse(JSON.parse(raw))
  const ids = new Set(pilot.map((item) => item.id))
  for (const product of parsed.products) {
    if (ids.has(product.id)) throw Error('Duplicate')
    ids.add(product.id)
  }
  return parsed.products
}
export function localPack() {
  try {
    return parsePack(localStorage.getItem(packKey) || '')
  } catch {
    return []
  }
}
export const cleanPrice = (value: string) =>
  value === '' ? undefined : Math.round(Math.max(0, Math.min(1e7, Number(value))) * 100) / 100
export const money = (price: number, currency: string, t: Translate) =>
  new Intl.NumberFormat(t('en-US', 'fr-FR'), { style: 'currency', currency }).format(price)
export function totals(items: Product[], t: Translate) {
  const summary = budget(items)
  const sums = summary.totals.map(({ amount, currency }) => money(amount, currency, t))
  return [...sums, ...(summary.missing ? [summary.missing + t(' unpriced', ' sans prix')] : [])].join(
    ' · ',
  )
}
export function compatibility(item: Product, car: Vehicle | undefined, t: Translate) {
  const status = fitment(item, car)
  if (status === 'listed') return t('Listed by manufacturer', 'Répertorié par le fabricant')
  if (status === 'outside') return t('Outside listed application', 'Hors application indiquée')
  if (item.target === 1)
    return t(
      'Verify bolt pattern, width, offset, bore and brake clearance',
      'Vérifier entraxe, largeur, déport, alésage et passage des freins',
    )
  if (item.target === 13) return t('Check sample and required length', 'Vérifier teinte et métrage')
  return t('Fitment unverified', 'Compatibilité à vérifier')
}
export function csv(items: Product[], car: Vehicle | undefined, t: Translate) {
  const quote = (v: unknown) => {
    const text = String(v ?? '')
    return '"' + (/^[\s]*[=+@-]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"'
  }
  const lines = [
    [
      'Vehicle',
      'Brand',
      'Product',
      'SKU',
      'Finish',
      'Diameter (in)',
      'Quantity',
      'Unit price',
      'Currency',
      'Subtotal',
      'Fitment',
      'URL',
    ],
    ...items.map((p) => [
      car ? Object.values(car).join(' ') : '',
      p.brand,
      p.name,
      p.sku,
      p.finish,
      p.diameter,
      p.quantity,
      p.price,
      p.currency,
      p.price === undefined ? '' : (Math.round(p.price * 100) * p.quantity) / 100,
      compatibility(p, car, t),
      p.url,
    ]),
    ...budget(items).totals.map(({ currency, amount }) => [
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      'Total',
      currency,
      amount,
    ]),
  ]
  return new Blob(['\ufeff' + lines.map((row) => row.map(quote).join(';')).join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  })
}
export type Listing = { item: Product; image?: string }
export async function lookup(url: string, signal: AbortSignal): Promise<Listing> {
  const publicURL = new URL(url)
  if (
    !['https://www.ozracing.com', 'https://maxtondesign.com', 'https://enkei.com'].includes(
      publicURL.origin,
    )
  )
    throw Error('Unsupported')
  const res = await fetch('/api/product', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url: publicURL.origin + publicURL.pathname }),
    signal,
  })
  if (!res.ok) throw Error()
  const data = await res.json()
  const item = productSchema.parse(data.item)
  if (data.image && /^data:image\/(png|jpeg|webp);base64,/.test(data.image)) {
    try {
      const bytes = Uint8Array.from(atob(data.image.split(',')[1]), (c) => c.charCodeAt(0))
      return { item, image: await readPhoto(new File([bytes], 'ref'), 1024) }
    } catch {
      /* Metadata remains usable without the image. */
    }
  }
  return { item }
}

export type Vision = keyof typeof visionModels
export async function recognize(
  provider: Vision,
  src: string,
  signal: AbortSignal,
  vision?: string,
): Promise<Vehicle> {
  const key = keys[provider]
  const image = (await resize(src, 1440)).toDataURL('image/jpeg', 0.88)
  const body = { provider, key, image, vision: provider === 'claude' ? models.claude : vision }
  if (provider === 'claude' && claudeRouter)
    return identify(
      fetch,
      { image, key: keys.openrouter, provider: 'openrouter' },
      signal,
      claudeModelID(models.claude),
    )
  if (provider === 'openrouter') return identify(fetch, body, signal)
  const res = await fetch('/api/identify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!res.ok) throw Error()
  return vehicleSchema.parse(await res.json())
}
