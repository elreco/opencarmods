import { z } from 'zod'
import { read } from './product.mjs'
import { productSchema } from '../../packages/core/parts.mjs'

// Store API v1 exposes public merchandise only. Each source owns a fixed set of paths.
const stores = {
  rota: { origin: 'https://www.rotawheels.com', brand: 'ROTA', target: 1 },
  sdm: { origin: 'https://www.3sdm.co.uk', brand: '3SDM', target: 1, category: 379 },
  dk: {
    origin: 'https://dkperformance.co.uk',
    target: 1,
    category: 437,
    media: 'https://cdn.boughtofeed.co.uk/images/wheels/brands/',
  },
  xuk: { origin: 'https://www.xukltd.com', target: 0 },
  wrap: { origin: 'https://www.covering.fr', target: 13, category: 66 },
}
const store = z.enum(Object.keys(stores))
const query = z
  .object({
    store,
    q: z.string().trim().max(72).default(''),
    page: z.number().int().min(1).max(2000).default(1),
  })
  .strict()
const file = z
  .object({
    store,
    path: z
      .string()
      .max(450)
      .regex(/^(?:[a-z0-9_-][a-z0-9_.-]*\/)*[a-z0-9_-][a-z0-9_.-]*\.(?:png|webp|jpe?g)$/i),
  })
  .strict()
const prefix = (s) => s.media ?? s.origin + '/wp-content/uploads/'
function photo(key, url) {
  const root = prefix(stores[key])
  if (typeof url !== 'string' || !url.startsWith(root)) return
  const params = file.safeParse({ store: key, path: url.slice(root.length) })
  if (params.success) return '/api/part-photo?' + new URLSearchParams(params.data)
}
function plain(v) {
  return String(v ?? '')
    .replace(/&#(\d{1,5});/g, (_, n) => String.fromCharCode(Number(n)))
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&times;', '×')
    .trim()
}
function location(name) {
  if (/body kit|aero kit/i.test(name)) return 0
  if (/spoiler|rear wing/i.test(name)) return 4
  if (/diffuser/i.test(name)) return 6
  if (/side skirts?/i.test(name)) return 5
  if (/rear bumper|rear splitter/i.test(name)) return 3
  if (/front (splitter|lip|bumper)/i.test(name)) return 2
  if (/head(light|lamp)/i.test(name)) return 7
  if (/tail(light|lamp)/i.test(name)) return 8
  if (/mirror/i.test(name)) return 9
  if (/bonnet|hood/i.test(name)) return 10
  if (/grille/i.test(name)) return 11
  if (/exhaust/i.test(name)) return 12
  return 0
}
function row(key, p) {
  const s = stores[key]
  const name = plain(p?.name)
  if (!Number.isSafeInteger(p?.id) || !p.permalink?.startsWith(s.origin + '/')) return []
  if (key === 'wrap' && !/covering|film adhésif/i.test(name)) return []
  const prices = p.prices
  const price = Number(prices?.price) / 10 ** Number(prices?.currency_minor_unit)
  const wheel = s.target === 1
  const size = Number(
    key === 'dk' ? name.match(/×(\d{2})(?:\.00)?\s*$/)?.[1] : name.match(/^(\d{2})×/)?.[1],
  )
  const item = productSchema.safeParse({
    id: 'woo-' + key + '-' + p.id,
    brand: s.brand ?? plain(p.brands?.[0]?.name),
    name,
    sku: plain(p.sku),
    url: p.permalink,
    target: s.target || location(name),
    quantity: wheel ? 4 : 1,
    ...(wheel && size >= 10 && size <= 32 && { sizes: [size], diameter: size }),
    ...(price > 0 &&
      p.is_purchasable &&
      productSchema.shape.currency.safeParse(prices?.currency_code).success && {
        price,
        currency: prices.currency_code,
      }),
  })
  if (!item.success) return []
  const img = p.images?.[0]
  const image = photo(key, img?.src)
  return [
    {
      item: item.data,
      image,
      thumbnail: photo(key, img?.thumbnail) ?? image,
      from: p.type === 'variable',
      soldOut: p.is_in_stock === false,
    },
  ]
}
async function search(transport, { store: key, q, page }, signal) {
  const s = stores[key]
  const params = new URLSearchParams({ per_page: '12', page: String(page) })
  if (s.category) params.set('category', String(s.category))
  if (q) params.set('search', q)
  if (key === 'wrap' && !q) params.set('search', 'covering')
  const { data, headers } = await read(
    transport,
    s.origin + '/wp-json/wc/store/v1/products?' + params,
    signal,
    2500000,
    ['application/json'],
  )
  const products = JSON.parse(data)
  if (!Array.isArray(products)) throw Error('Invalid catalog')
  return {
    results: products.slice(0, 12).flatMap((p) => row(key, p)),
    more: page < Math.min(2000, Number(headers.get('x-wp-totalpages'))),
  }
}
export function registerStores(app, transport) {
  let active = 0
  for (const media of [false, true]) {
    app.route({
      method: media ? 'GET' : 'POST',
      url: media ? '/api/part-photo' : '/api/catalog',
      bodyLimit: 1024,
      config: { rateLimit: { max: media ? 120 : 24, timeWindow: 60000 } },
      handler: async (req, res) => {
        if (req.headers['sec-fetch-site'] === 'cross-site')
          return res.code(403).send({ error: 'Origin' })
        const parsed = media ? file.safeParse(req.query) : query.safeParse(req.body)
        if (!parsed.success) return res.code(400).send({ error: 'Invalid catalog request' })
        if (active >= 24) return res.code(429).send({ error: 'Busy' })
        const ctrl = new AbortController()
        res.raw.once('close', () => ctrl.abort())
        const signal = AbortSignal.any([ctrl.signal, AbortSignal.timeout(15000)])
        active++
        try {
          if (!media) {
            res.header('Cache-Control', 'no-store')
            return await search(transport, parsed.data, signal)
          }
          const { store: key, path } = parsed.data
          const { type, data } = await read(transport, prefix(stores[key]) + path, signal, 4000000, [
            'image/png',
            'image/webp',
            'image/jpeg',
          ])
          return res.header('Cache-Control', 'private, max-age=900').type(type).send(data)
        } catch {
          return res.code(502).send({ error: 'Store unavailable' })
        } finally {
          active--
        }
      },
    })
  }
}
