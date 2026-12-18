import { registerStores } from './stores.mjs'
import { Readable } from 'node:stream'
import { frames } from './frames.mjs'
import { productURL, fetchProduct } from './product.mjs'
import { identify, identification } from '../../packages/core/identify.mjs'
import Fastify from 'fastify'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import serve from '@fastify/static'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { existsSync } from 'node:fs'
import { buildRequest, defaults, relay, unpack } from '../../packages/core/providers.mjs'
export async function server(transport = fetch) {
  const app = Fastify({ logger: false, bodyLimit: 16 * 1024 * 1024, requestTimeout: 60000 })
  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        upgradeInsecureRequests: null,
        defaultSrc: ["'self'"],
        mediaSrc: ["'self'", 'blob:'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        fontSrc: ["'self'", 'data:'],
        workerSrc: ["'self'", 'blob:'],
        connectSrc: ["'self'", 'https://openrouter.ai'],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  })
  await app.register(rateLimit, {
    global: false,
    max: 15,
    timeWindow: 60000,
    keyGenerator: (req) => (process.env.FLY_APP_NAME ? req.headers['fly-client-ip'] || req.ip : req.ip),
  })
  registerStores(app, transport)
  // Only the hosted public comparison page reports anonymous funnel events.
  if (process.env.FLY_APP_NAME === 'opencarmods') {
    app.post(
      '/api/demo/:channel/:action',
      { bodyLimit: 64, config: { rateLimit: { max: 30, timeWindow: 60000 } } },
      async (req, res) => {
        const { channel, action } = req.params
        if (
          req.headers.origin !== 'https://opencarmods.fly.dev' ||
          !['producthunt', 'github', 'press', 'share', 'directory', 'creator', 'direct'].includes(
            channel,
          ) ||
          !['open', 'compare', 'source', 'studio', 'share'].includes(action)
        )
          return res.code(400).send()
        console.info('demo-event', channel, action)
        return res.code(204).send()
      },
    )
  }
  const custom = process.env.OCM_IMAGE_ENDPOINT
  app.get('/health', () => ({ ok: true, version: process.env.REVISION || 'dev' }))
  app.get('/api/providers', () => ({
    ...defaults,
    ...(custom ? { custom: process.env.OCM_IMAGE_MODEL || 'default' } : {}),
  }))
  for (const route of ['product', 'identify']) {
    let active = 0
    app.post(
      '/api/' + route,
      {
        bodyLimit: route === 'product' ? 2048 : 3000000,
        config: { rateLimit: { max: route === 'product' ? 24 : 8, timeWindow: 60000 } },
      },
      async (req, res) => {
        res.header('Cache-Control', 'no-store')
        if (req.headers['sec-fetch-site'] === 'cross-site')
          return res.code(403).send({ error: 'Origin' })
        let input
        try {
          input = route === 'product' ? productURL(req.body?.url) : identification.parse(req.body)
        } catch {
          return res.code(400).send({ error: 'Invalid request' })
        }
        if (active >= 6) return res.code(429).send({ error: 'Busy' })
        const stop = new AbortController()
        res.raw.once('close', () => stop.abort())
        const signal = AbortSignal.any([
          stop.signal,
          AbortSignal.timeout(route === 'product' ? 15000 : 60000),
        ])
        active++
        try {
          return route === 'product'
            ? await fetchProduct(transport, input, signal)
            : await identify(transport, input, signal)
        } catch {
          return res.code(502).send({ error: 'Unavailable' })
        } finally {
          active--
        }
      },
    )
  }
  let active = 0
  app.post('/api/edit', { config: { rateLimit: { max: 15, timeWindow: 60000 } } }, async (req, res) => {
    res.header('Cache-Control', 'no-store')
    if (req.headers['sec-fetch-site'] === 'cross-site') return res.code(403).send({ error: 'Origin' })
    const parsed = relay.safeParse(req.body)
    if (!parsed.success || (parsed.data.provider === 'custom' && !custom))
      return res.code(400).send({ error: 'Invalid request' })
    if (active >= 3) return res.code(429).send({ error: 'Busy' })
    const stop = new AbortController()
    res.raw.once('close', () => stop.abort())
    active++
    try {
      const [url, init] = buildRequest(parsed.data, custom)
      const r = await transport(url, {
        ...init,
        signal: AbortSignal.any([stop.signal, AbortSignal.timeout(210000)]),
      })
      if (!r.ok) {
        await r.body?.cancel()
        return res.code(r.status >= 400 ? r.status : 502).send({ error: 'Provider rejected request' })
      }
      if (
        parsed.data.provider === 'openai' &&
        parsed.data.progress &&
        r.headers.get('content-type')?.includes('text/event-stream')
      ) {
        res.type('application/x-ndjson').header('X-Accel-Buffering', 'no')
        await res.send(Readable.from(frames(r.body), { objectMode: false }))
        return
      }
      return unpack(parsed.data.provider, await r.json())
    } catch (e) {
      return res
        .code(e.name === 'TimeoutError' ? 504 : 502)
        .send({ error: 'Image provider unavailable' })
    } finally {
      active--
    }
  })
  app.setErrorHandler((err, req, res) =>
    res.code(err.statusCode || 500).send({ error: 'Request failed' }),
  )
  // Only the isolated car detector worker needs to compile the local inference runtime.
  app.addHook('onSend', async (req, res, payload) => {
    if (/^\/assets\/car\.worker-[\w-]+\.js$/.test(req.url))
      res.header(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self' blob:",
      )
    return payload
  })
  const root = fileURLToPath(new URL('../web/dist', import.meta.url))
  if (existsSync(root)) await app.register(serve, { root })
  return app
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const app = await server()
  await app.listen({ host: process.env.HOST || '127.0.0.1', port: Number(process.env.PORT || 8080) })
}
