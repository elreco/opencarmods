import test from 'node:test'
import assert from 'node:assert/strict'
import { server } from '../apps/server/index.mjs'
import { buildRequest, unpack, relay } from '../packages/core/providers.mjs'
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
test('Preview settings reach each image API without lowering final quality', () => {
  const preview = relay.parse({ ...body, quick: true })
  const [, draft] = buildRequest(preview)
  assert.equal(draft.body.get('quality'), 'low')
  assert.equal(draft.body.get('output_format'), 'jpeg')
  assert.equal(buildRequest(body)[1].body.has('quality'), false)
  assert.equal(
    unpack('openai', { data: [{ b64_json: '/9j/AAAA' }] }).image,
    'data:image/jpeg;base64,/9j/AAAA',
  )
  const config = (provider, quick) => JSON.parse(buildRequest({ ...preview, provider, quick })[1].body)
  assert.equal(config('gemini', true).generationConfig.imageConfig.imageSize, '512')
  assert.equal(config('openrouter', true).resolution, '512')
  assert.equal(config('gemini', false).generationConfig.imageConfig, undefined)
  assert.equal(config('openrouter', false).resolution, undefined)
})
test('OpenAI streams two sanitized preview frames then the final image in one request', async () => {
  let calls = 0
  const app = await server(async (_, options) => {
    calls++
    assert.equal(options.body.get('stream'), 'true')
    assert.equal(options.body.get('partial_images'), '2')
    const event = (type) =>
      'data: ' +
      JSON.stringify({ type: 'image_edit.' + type, b64_json: 'AAAA', debug: 'private' }) +
      '\r\n\r\n'
    const s = event('partial_image').repeat(3) + event('completed')
    return new Response(
      new ReadableStream({
        start(controller) {
          for (let i = 0; i < s.length; i += 7)
            controller.enqueue(new TextEncoder().encode(s.slice(i, i + 7)))
          controller.close()
        },
      }),
      { headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } },
    )
  })
  try {
    const result = await app.inject({
      method: 'POST',
      url: '/api/edit',
      payload: { ...body, quick: true, progress: true },
    })
    assert.equal(result.statusCode, 200)
    assert.equal(calls, 1)
    assert.deepEqual(
      result.body
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line)),
      [false, false, true].map((done) => ({ image: img, done })),
    )
  } finally {
    await app.close()
  }
})
test('Codex reconnect needs a fresh proof from the paired browser', async () => {
  const { connector } = await import('../apps/connector/bridge.mjs')
  const { generateKeyPairSync, sign } = await import('node:crypto')
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const origin = 'https://studio.example'
  const { app, pin } = connector(origin, async () => ({}))
  const post = (url, payload, headers = {}) =>
    app.inject({
      method: 'POST',
      url,
      payload,
      headers: { host: '127.0.0.1:49381', origin, ...headers },
    })
  try {
    const data = { pin, publicKey: publicKey.export({ format: 'der', type: 'spki' }).toString('base64') }
    assert.equal((await post('/pair', data, { origin: 'https://other.example' })).statusCode, 403)
    const { token } = (await post('/pair', data)).json()
    assert.ok(token)
    assert.equal((await post('/pair', data)).statusCode, 403)
    const { nonce } = (await post('/challenge', {})).json()
    const signature = sign('sha256', Buffer.from(nonce), {
      key: privateKey,
      dsaEncoding: 'ieee-p1363',
    }).toString('base64')
    assert.equal((await post('/resume', { signature })).json().token, token)
    assert.equal((await post('/resume', { signature })).statusCode, 403)
    const headers = { authorization: 'Bearer ' + token }
    assert.equal((await post('/forget', {}, headers)).statusCode, 200)
    assert.equal((await post('/edit', {}, headers)).statusCode, 401)
  } finally {
    await app.close()
  }
})
