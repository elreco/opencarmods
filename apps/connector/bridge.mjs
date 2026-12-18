import Fastify from 'fastify'
import { randomBytes, createPublicKey, verify } from 'node:crypto'
import { job } from '../../packages/core/providers.mjs'
import { runCodex } from './codex.mjs'

const random = () => randomBytes(32).toString('hex')
export function connector(origin, execute = runCodex) {
  const app = Fastify({ logger: false, bodyLimit: 16 * 1024 * 1024 })
  const pin = randomBytes(16).toString('hex')
  const token = random()
  let busy = false,
    paired = false,
    pairing = false,
    device,
    pending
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
    if (
      !['/pair', '/challenge', '/resume'].includes(req.url) &&
      (!paired || req.headers.authorization !== 'Bearer ' + token)
    )
      return res.code(401).send()
  })
  app.options('/*', async () => {})
  app.post('/pair', { bodyLimit: 2048 }, async (req, res) => {
    if (paired || pairing || req.body?.pin !== pin) return res.code(403).send()
    pairing = true
    try {
      let key
      if (req.body.publicKey) {
        key = createPublicKey({
          key: Buffer.from(req.body.publicKey, 'base64'),
          format: 'der',
          type: 'spki',
        })
        if (key.asymmetricKeyType !== 'ec' || key.asymmetricKeyDetails?.namedCurve !== 'prime256v1')
          return res.code(400).send()
      }
      await execute(null, AbortSignal.timeout(15000))
      if (res.raw.destroyed) return
      device = key
      paired = true
      return { token }
    } catch {
      return res.code(503).send({ error: 'Check Codex sign-in' })
    } finally {
      pairing = false
    }
  })
  app.post('/challenge', async () => {
    if (!device) return { paired }
    pending = { nonce: random(), until: Date.now() + 30000 }
    return { paired, nonce: pending.nonce }
  })
  app.post('/resume', { bodyLimit: 2048 }, async (req, res) => {
    const proof = pending
    pending = undefined
    if (
      !paired ||
      !device ||
      !proof ||
      Date.now() > proof.until ||
      typeof req.body?.signature !== 'string' ||
      !verify(
        'sha256',
        Buffer.from(proof.nonce),
        { key: device, dsaEncoding: 'ieee-p1363' },
        Buffer.from(req.body.signature, 'base64'),
      )
    )
      return res.code(403).send()
    return { token }
  })
  app.post('/forget', async () => {
    device = undefined
    pending = undefined
    paired = false
    // Close the pairing window too. Restarting creates a new code and bearer.
    pairing = true
    return { ok: true }
  })
  app.post('/edit', async (req, res) => {
    const parsed = job.safeParse(req.body)
    if (!parsed.success) return res.code(400).send()
    if (busy) return res.code(429).send()
    busy = true
    const ctrl = new AbortController()
    res.raw.once('close', () => ctrl.abort())
    try {
      return await execute(parsed.data, AbortSignal.any([ctrl.signal, AbortSignal.timeout(300000)]))
    } catch {
      return res.code(502).send({ error: 'Image editing unavailable' })
    } finally {
      busy = false
    }
  })
  return { app, pin }
}
