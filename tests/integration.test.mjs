import test from 'node:test'
import assert from 'node:assert/strict'
import { server } from '../apps/server/index.mjs'
import { buildRequest, unpack } from '../packages/core/providers.mjs'
const img = 'data:image/png;base64,AAAA'
const body = {
  provider: 'openai',
  model: 'gpt-image-2',
  key: 'test-only-not-real',
  prompt: 'Blue body',
  images: [img, img],
}
test('Fixed providers, multiple inputs, normalized outputs', () => {
  const [url, o] = buildRequest(body)
  assert.equal(url, 'https://api.openai.com/v1/images/edits')
  assert.equal(o.body.getAll('image[]').length, 2)
  const [, g] = buildRequest({ ...body, provider: 'gemini' })
  assert.equal(JSON.parse(g.body).contents[0].parts[0].inlineData.data, 'AAAA')
  const [, r] = buildRequest({ ...body, provider: 'openrouter' })
  assert.equal(JSON.parse(r.body).input_references[1].image_url.url, img)
  assert.equal(unpack('claude', { content: [{ type: 'text', text: 'red' }] }).prompt, 'red')
  assert.equal(
    unpack('gemini', {
      candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: 'AAAA' } }] } }],
    }).image,
    img,
  )
  assert.throws(() => unpack('openai', {}))
})
test('Relay isolates provider errors and rejects arbitrary endpoints, bodies, origins', async () => {
  const app = await server(
    async (url, req) =>
      new Response(JSON.stringify({ secret: req.headers.authorization }), { status: 401 }),
  )
  const post = (payload, headers = {}) =>
    app.inject({ method: 'POST', url: '/api/edit', payload, headers })
  const reply = await post(body)
  assert.equal(reply.statusCode, 401)
  assert.ok(!reply.body.includes(body.key))
  assert.equal(reply.headers['cache-control'], 'no-store')
  assert.equal((await post({ ...body, provider: 'custom' })).statusCode, 400)
  assert.equal((await post({ ...body, images: ['http://example.org'] })).statusCode, 400)
  assert.equal((await post(body, { 'sec-fetch-site': 'cross-site' })).statusCode, 403)
  await app.close()
})
test('Usable health check and real server response parsing', async () => {
  const app = await server(async () => Response.json({ data: [{ b64_json: 'AAAA' }] }))
  assert.equal((await app.inject('/health')).json().ok, true)
  assert.equal((await app.inject({ method: 'POST', url: '/api/edit', payload: body })).json().image, img)
  await app.close()
})
