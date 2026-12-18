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
    ['G53', 'Flame Red', 'Gloss', '#d21d27'],
    ['G344', 'Liquid Copper', 'Gloss Metallic', '#af5636'],
    ['G335', 'Lemon Sting', 'Gloss Metallic', '#d6d82c'],
    ['G356', 'Atomic Teal', 'Gloss Metallic', '#007779'],
    ['G127', 'Boat Blue', 'Gloss', '#1b335c'],
    ['G217', 'Deep Blue Metallic', 'Gloss Metallic', '#163785'],
    ['G77', 'Sky Blue', 'Gloss', '#39a0d4'],
    ['G348', 'Fierce Fuchsia', 'Gloss Metallic', '#a81d63'],
    ['GP99', 'Black Rose', 'Gloss Metallic', '#511e35'],
    ['G212', 'Black Metallic', 'Gloss Metallic', '#26262a'],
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
  ...[
    ['racing/rpf1', 'RPF1', 'Silver', [14, 15, 16, 17, 18]],
    ['racing/nt03m', 'NT03+M', 'F1 Silver', [18]],
    ['racing/pf01', 'PF01', 'Silver', [15, 16, 17, 18]],
    ['racing/pf01ss', 'PF01SS', 'Silver', [17]],
    ['racingrevolution/nt03rr', 'NT03RR', 'Matte Gunmetal', [17, 18]],
    ['racingrevolution/gtc01rr', 'GTC01RR', 'Matte Gunmetal', [18]],
    ['tuning/ts-5', 'TS-5', 'Storm Gray', [17, 18]],
    ['tuning/t6r', 'T6R', 'Gloss Black', [17, 18]],
  ].map(([path, name, finish, sizes]) => ({
    id: 'enkei-' + path.split('/')[1],
    brand: 'Enkei',
    name,
    finish,
    sizes,
    url: 'https://enkei.com/shop/wheels/' + path + '/',
    target: 1,
    quantity: 4,
  })),
  ...[
    ['i-tech/alleggerita-hlt', 'Alleggerita HLT', 'Gloss Black', [16, 17, 18]],
    ['i-tech/leggera-hlt', 'Leggera HLT', 'Gloss Black', [17, 18, 19, 20, 21]],
    ['i-tech/ultraleggera-hlt', 'Ultraleggera HLT', 'Gloss Black', [19, 20]],
    ['i-tech/formula-hlt-5h', 'Formula HLT 5H', 'Grigio Corsa', [17, 18, 19]],
    ['i-tech/hypergt-hlt', 'HyperGT HLT', 'Star Graphite', [17, 18, 19, 20]],
    ['sport/rally-racing', 'Rally Racing', 'Gloss Black / Silver Lettering', [17, 18, 19]],
    ['all-terrain/rally-raid', 'Rally Raid', 'Gloss Bronze / Black Lettering', [17, 18]],
    ['sport/omnia', 'Omnia', 'Matt Black', [17, 18]],
    ['i-tech/superturismo-aero', 'Superturismo Aero', 'Star Graphite', [18, 19, 20]],
  ].map(([path, name, finish, sizes]) => ({
    id: 'oz-' + path.split('/')[1],
    brand: 'OZ Racing',
    name,
    finish,
    sizes,
    url: 'https://www.ozracing.com/alloy-wheels/oz-racing/' + path,
    target: 1,
    quantity: 4,
  })),
  ...[
    ['010M', 'white', '#f0f1f1'],
    ['285M', 'nato olive', '#3b4231'],
    ['793M', 'Millennium Grey', '#8f9a9e'],
    ['795M', 'Steel', '#565e61'],
    ['070M', 'black', '#1c1c1c'],
    ['055M', 'mint', '#57ceb7'],
    ['201', 'Crocus yellow', '#f6df21'],
    ['235', 'Canary yellow', '#f1da00'],
    ['020', 'Golden yellow', '#ffad00'],
    ['363', 'Daggi orange', '#e64f00'],
    ['028', 'Cardinal red', '#c00019'],
    ['371', 'Chili red', '#a3000d'],
    ['045', 'Soft pink', '#ec7bb4'],
    ['077', 'Telemagenta', '#c22e70'],
    ['056', 'Ice blue', '#38a0d4'],
    ['547', 'Fjord blue', '#0075b9'],
    ['509', 'Sea blue', '#00489a'],
    ['057', 'Traffic blue', '#004594'],
    ['049', 'King blue', '#142d7a'],
    ['511', 'Night blue', '#082c73'],
    ['464', 'Lawn green', '#71bd00'],
    ['622', 'Fir tree green', '#013929'],
    ['553', 'Lagoon', '#00799c'],
    ['724', 'Ice grey', '#a3a4a1'],
  ].map(([code, name, color]) => ({
    id: 'oracal-970ra-' + code,
    brand: 'ORACAL',
    name: '970RA ' + name,
    sku: code,
    color,
    finish: code.endsWith('M') ? 'Matte' : 'Gloss',
    target: 13,
    url: 'https://www.orafol.com/en/australia/products/oracal-970ra-premium-wrapping-cast',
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
