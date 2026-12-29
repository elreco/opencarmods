import { productSchema, products, webLink } from '../../packages/core/parts.mjs'

// Construct a new request only for a public product route on a fixed origin.
// Do not forward cookies, user queries, redirects or arbitrary image hosts.
const oz = 'https://www.ozracing.com'
const enkei = 'https://enkei.com'
const mx = 'https://maxtondesign.com'
export function productURL(input) {
  const u = new URL(webLink.parse(input))
  if (
    u.origin === oz &&
    /^\/(?:[a-z]{2}\/)?alloy-wheels\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+\/?$/i.test(u.pathname)
  )
    return oz + u.pathname.replace(/\/$/, '')
  if (u.origin === enkei && /^\/shop\/wheels\/[a-z0-9-]+\/[a-z0-9-]+\/?$/.test(u.pathname))
    return enkei + u.pathname.replace(/\/?$/, '/')
  if (u.origin === mx) {
    const path = u.pathname.match(
      /^\/(?:([a-z]{2})\/)?(?:collections\/[a-z0-9-]+\/)?products\/([a-z0-9-]+)\/?$/i,
    )
    if (path) return mx + '/' + (path[1] ? path[1] + '/' : '') + 'products/' + path[2]
  }
  throw Error('Unsupported store')
}
export async function read(transport, url, signal, limit, types) {
  const res = await transport(url, { signal, redirect: 'error' })
  const type = res.headers.get('content-type')?.split(';')[0]
  if (!res.ok || !types.includes(type) || Number(res.headers.get('content-length')) > limit) {
    await res.body?.cancel()
    throw Error('Unavailable')
  }
  let size = 0
  const chunks = []
  for await (const chunk of res.body) {
    size += chunk.length
    if (size > limit) throw Error('Size')
    chunks.push(chunk)
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length }
  // Node's Fastify expects Buffer for binary responses; Workers accepts Uint8Array.
  return { data: typeof Buffer === 'undefined' ? bytes : Buffer.from(bytes.buffer), type, headers: res.headers }
}
function base64(bytes) {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64')
  if (typeof bytes.toBase64 === 'function') return bytes.toBase64()
  let binary = ''
  for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return btoa(binary)
}
function tags(html) {
  const result = new Map()
  for (const [tag] of html.matchAll(/<meta\s[^>]{1,2048}>/gi)) {
    const key = tag.match(/property=["']([\w:.-]+)["']/i)?.[1]
    const value = tag.match(/content="([^"]+)"/i)?.[1]
    if (key && value) result.set(key, value.replaceAll('&amp;', '&').replaceAll('&quot;', '"').trim())
  }
  return result
}
export async function fetchProduct(transport, url, signal) {
  const { data } = await read(transport, url, signal, 1800000, ['text/html'])
  const html = new TextDecoder().decode(data)
  const meta = tags(html)
  const japanese = url.startsWith(enkei + '/')
  const wheel = japanese || url.startsWith(oz + '/')
  const name = meta
    .get('og:title')
    ?.replace(/^Alloy Wheels - | - OZ Racing$/g, '')
    .slice(0, 160)
  if (!name) throw Error('No product')
  const known = products.find((item) => item.url === url)
  const currency = meta.get('og:price:currency')
  const price = meta.get('og:price:amount')?.replace(',', '.')
  const sku = html.match(/"sku"\s*:\s*"([\w.-]{1,90})"/)?.[1]
  const target = wheel
    ? 1
    : /front splitter|front bumper/i.test(name)
      ? 2
      : /side skirt/i.test(name)
        ? 5
        : /spoiler/i.test(name)
          ? 4
          : /diffuser/i.test(name)
            ? 6
            : 0
  const sizes = [
    ...(
      html.replace(/<[^>]+>/g, ' ').match(/Diameters available for([\s\d"]{1,160})/i)?.[1] ?? ''
    ).matchAll(/(\d{2})"/g),
  ].map((m) => Number(m[1]))
  const item = productSchema.parse({
    id: crypto.randomUUID(),
    brand: japanese ? 'Enkei' : wheel ? 'OZ Racing' : 'Maxton Design',
    url,
    name,
    target,
    sizes,
    quantity: wheel ? 4 : 1,
    ...known,
    ...(sku && { sku }),
    ...(currency && /^\d{1,7}(\.\d\d?)?$/.test(price) && { price: Number(price), currency }),
  })
  let image
  try {
    const img = new URL(meta.get('og:image'))
    const origin = japanese ? enkei : wheel ? oz : mx
    const prefix = japanese ? '/wp-content/uploads/' : wheel ? '/images/products/wheels/' : '/cdn/shop/'
    if (
      img.origin === origin &&
      img.pathname.startsWith(prefix) &&
      /\.(webp|jpe?g|png)$/i.test(img.pathname)
    ) {
      const asset = await read(
        transport,
        origin + img.pathname + (/^\?v=\d+$/.test(img.search) ? img.search : ''),
        signal,
        4000000,
        ['image/png', 'image/webp', 'image/jpeg'],
      )
      image = 'data:' + asset.type + ';base64,' + base64(asset.data)
    }
  } catch {
    /* Keep the editable product even if its photo is missing. */
  }
  return { item, image }
}
