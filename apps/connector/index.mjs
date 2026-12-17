import Fastify from 'fastify'
import { randomBytes } from 'node:crypto'
import { job } from '../../packages/core/providers.mjs'
import { runCodex } from './codex.mjs'
const app = Fastify({ logger: false, bodyLimit: 16 * 1024 * 1024 })
const origin = new URL(process.env.OCM_ORIGIN || 'https://opencarmods.fly.dev').origin
const pin = randomBytes(12).toString('hex')
const token = randomBytes(32).toString('hex')
let paired = false,
  busy = false
app.addHook('onRequest', async (req, res) => {
  if (req.headers.host !== '127.0.0.1:49381' || req.headers.origin !== origin)
    return res.code(403).send()
  res.headers({
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Private-Network': 'true',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Cache-Control': 'no-store',
  })
  if (req.method === 'OPTIONS') return res.code(204).send()
  if (req.url !== '/pair' && (!paired || req.headers.authorization !== 'Bearer ' + token))
    return res.code(401).send()
})
app.options('/*', async () => {})
app.post('/pair', async (req, res) => {
  if (paired || req.body?.pin !== pin) return res.code(403).send()
  paired = true
  try {
    await runCodex(null, AbortSignal.timeout(15000))
    return { token }
  } catch {
    paired = false
    return res.code(503).send({ error: 'Run codex login first' })
  }
})
app.post('/edit', async (req, res) => {
  const parsed = job.safeParse(req.body)
  if (!parsed.success) return res.code(400).send()
  if (busy) return res.code(429).send()
  busy = true
  const ctrl = new AbortController()
  res.raw.once('close', () => ctrl.abort())
  try {
    return await runCodex(parsed.data, AbortSignal.any([ctrl.signal, AbortSignal.timeout(300000)]))
  } catch {
    return res.code(502).send({ error: 'Image editing unavailable' })
  } finally {
    busy = false
  }
})
await app.listen({ port: 49381, host: '127.0.0.1' })
console.log(
  'Pair only with ' + origin + ' using this one-time code: ' + pin + '\nPress Ctrl+C to disconnect.',
)
