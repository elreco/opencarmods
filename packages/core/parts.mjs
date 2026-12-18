import { z } from 'zod'
export const vehicleSchema = z.object({
  make: z.string().trim().max(48),
  model: z.string().trim().max(64),
  color: z.string().trim().max(64).optional(),
  existing: z.string().trim().max(240).optional(),
  protectedAreas: z
    .array(
      z.object({
        x: z.number().min(0).max(1),
        y: z.number().min(0).max(1),
        w: z.number().positive().max(0.36),
        h: z.number().positive().max(0.22),
      }),
    )
    .max(8)
    .optional(),
  generation: z.string().trim().max(48),
  trim: z.string().trim().max(64),
  year: z.string().regex(/^(?:19\d\d|20\d\d)?$/),
})
export const webLink = z
  .string()
  .max(1024)
  .refine((value) => {
    if (!value) return true
    try {
      const url = new URL(value)
      return url.protocol === 'https:' && !url.username && !url.password
    } catch {
      return false
    }
  })
export const productSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9._-]{1,90}$/),
  brand: z.string().trim().max(64),
  name: z.string().trim().min(1).max(160),
  sku: z.string().trim().max(90).default(''),
  url: webLink.default(''),
  target: z.number().int().min(0).max(13),
  finish: z.string().trim().max(80).default(''),
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .optional(),
  sizes: z.array(z.number().int().min(10).max(32)).max(23).default([]),
  diameter: z.number().int().min(10).max(32).optional(),
  price: z.number().min(0).max(10000000).optional(),
  currency: z.enum(['EUR', 'USD', 'GBP', 'CAD', 'AUD', 'CHF', 'JPY', 'PLN']).default('EUR'),
  quantity: z.number().int().min(1).max(999).default(1),
})
export const packSchema = z.object({
  format: z.literal('opencarmods.parts.v1'),
  products: z.array(productSchema).min(1).max(200),
})
const oz = 'https://www.ozracing.com/alloy-wheels/oz-racing/sport/'
const maxton = 'https://maxtondesign.com/products/'
const wraps = 'https://www.3mfrance.fr/3M/fr_FR/p/d/b5005081006/'
const golf = 'front-splitter-compatible-with-volkswagen-golf-gti-gte-gtd-r-line-mk8'
const facelift = 'front-splitter-v-2-compatible-with-volkswagen-golf-gti-gte-r-line-mk8-facelift'
export const products = [
  ...[
    ['ultraleggera', 'Ultraleggera', 'Matt Bronze', [15, 16, 17, 18]],
    ['superturismo-wrc', 'Superturismo WRC', 'Race White', [14, 15, 16, 17, 18]],
    ['superturismo-gt', 'Superturismo GT', 'Matt Black', [14, 15, 16, 17, 18, 19]],
    ['superturismo-lm', 'Superturismo LM', 'Matt Graphite', [17, 18, 19, 21]],
  ].map(([slug, name, finish, sizes]) => ({
    id: 'oz-' + slug,
    brand: 'OZ Racing',
    name,
    finish,
    sizes,
    url: oz + slug,
    target: 1,
    quantity: 4,
  })),
  ...[
    ['G13', 'Hot Rod Red', 'Gloss', '#b71622'],
    ['G55', 'Lucid Yellow', 'Gloss', '#f5d733'],
    ['M54', 'Orange', 'Matte', '#ee651a'],
    ['G16', 'Light Green', 'Gloss', '#92c441'],
    ['S10', 'White', 'Satin', '#e0e1df'],
    ['S12', 'Black', 'Satin', '#202124'],
    ['G83', 'Dark Red', 'Gloss', '#640f22'],
    ['M22', 'Deep Black', 'Matte', '#121214'],
  ].map(([sku, name, finish, color]) => ({
    id: '3m-' + sku,
    brand: '3M',
    name: '2080 ' + name,
    sku,
    finish,
    color,
    url: wraps,
    target: 13,
  })),
  {
    id: 'mx-golf8',
    brand: 'Maxton Design',
    name: 'Golf Mk8 · Front Splitter',
    sku: 'VW-GO-8-GTI-FD1G',
    url: maxton + golf,
    target: 2,
    price: 199,
  },
  {
    id: 'mx-golf8f',
    brand: 'Maxton Design',
    name: 'Golf Mk8 Facelift · Front Splitter V.2',
    sku: 'VW-GO-8F-GTI-FD2G',
    url: maxton + facelift,
    target: 2,
    price: 199,
  },
].map((item) => productSchema.parse(item))

// Only curated manufacturer references can be matched. Never trust a pack's fitment claim.
export function fitment(item, car) {
  const known = products.find(
    (p) =>
      p.sku &&
      p.sku === item.sku &&
      p.url === item.url &&
      p.brand === item.brand &&
      p.target === item.target,
  )
  if (known?.brand !== 'Maxton Design' || !car) return 'unknown'
  const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const make = clean(car.make),
    model = clean(car.model),
    gen = clean(car.generation),
    trim = clean(car.trim)
  const late = known.id === 'mx-golf8f'
  const variants = late ? ['gti', 'gte', 'rline'] : ['gti', 'gte', 'gtd', 'rline']
  if (
    (make && !['vw', 'volkswagen'].includes(make)) ||
    (model && model !== 'golf') ||
    (trim && !variants.includes(trim)) ||
    (car.year && (late ? +car.year < 2024 : +car.year < 2019 || +car.year > 2024))
  )
    return 'outside'
  if (!make || !model || !trim || !gen || !car.year) return 'unknown'
  if (['mk85', '85', 'mk8facelift', '8facelift'].includes(gen)) return late ? 'listed' : 'outside'
  if (['mk8', '8', 'golf8', 'viii'].includes(gen)) {
    if (+car.year >= 2024) return 'unknown'
    return late ? 'outside' : 'listed'
  }
  if (['mk8prefacelift', '8prefacelift', 'mk8phase1'].includes(gen)) return late ? 'outside' : 'listed'
  return 'unknown'
}

export function budget(items) {
  const sums = new Map()
  let missing = 0
  for (const p of items) {
    if (p.price === undefined) {
      missing++
      continue
    }
    const cents = Math.round(p.price * 100) * p.quantity
    sums.set(p.currency, (sums.get(p.currency) ?? 0) + cents)
  }
  return {
    totals: Array.from(sums, ([currency, cents]) => ({ currency, amount: cents / 100 })),
    missing,
  }
}
