import test from 'node:test'
import assert from 'node:assert/strict'
import { server } from '../apps/server/index.mjs'
import { products, budget, fitment, packSchema } from '../packages/core/parts.mjs'
import { productURL } from '../apps/server/product.mjs'
import { identify } from '../packages/core/identify.mjs'
test('Catalog links are limited to public manufacturer routes and fixed media origins', async () => {
  for (const url of [
    'https://other.invalid/products/part',
    'https://maxtondesign.com/',
    'https://maxtondesign.com:8001/products/fake',
    'http://maxtondesign.com/products/fake',
  ])
    assert.throws(() => productURL(url))
  const urls = []
  const app = await server(async (url, options) => {
    urls.push(url)
    assert.equal(options.redirect, 'error')
    return new Response(
      '<meta property="og:title" content="Front Splitter"><meta property="og:image" content="https://other.invalid/asset.jpg"><meta property="og:price:amount" content="249,90"><meta property="og:price:currency" content="EUR">',
      { headers: { 'Content-Type': 'text/html' } },
    )
  })
  const post = (url) => app.inject({ method: 'POST', url: '/api/product', payload: { url } })
  assert.equal((await post('https://other.invalid/products/fake')).statusCode, 400)
  const reply = await post('https://maxtondesign.com/products/test-part/?ref=test')
  assert.equal(reply.statusCode, 200)
  assert.equal(reply.json().item.price, 249.9)
  assert.equal(reply.json().image, undefined)
  assert.deepEqual(urls, ['https://maxtondesign.com/products/test-part'])
  await app.close()
})
test('Import manufacturer image, finish and wheel sizes without redirect', async () => {
  const app = await server(async (url) =>
    url.endsWith('rim.png')
      ? new Response('image', { headers: { 'Content-Type': 'image/png' } })
      : new Response(
          '<meta property="og:title" content="Alloy Wheels - Ultraleggera - OZ Racing"><meta property="og:image" content="https://www.ozracing.com/images/products/wheels/rim.png">',
          { headers: { 'Content-Type': 'text/html' } },
        ),
  )
  const reply = await app.inject({
    method: 'POST',
    url: '/api/product',
    payload: { url: products[0].url },
  })
  assert.equal(reply.json().image, 'data:image/png;base64,aW1hZ2U=')
  assert.equal(reply.json().item.finish, 'Matt Bronze')
  assert.deepEqual(reply.json().item.sizes, [15, 16, 17, 18])
  await app.close()
})
test('Fitment needs a curated reference, generation, phase, trim and year', () => {
  const car = { make: 'Volkswagen', model: 'Golf', generation: 'Mk8', trim: 'GTI', year: '2022' }
  const early = products.at(-2),
    late = products.at(-1)
  assert.equal(fitment(early, car), 'listed')
  assert.equal(fitment(late, car), 'outside')
  assert.equal(fitment(early, { ...car, year: '2024' }), 'unknown')
  assert.equal(fitment(late, { ...car, year: '2024', generation: 'Mk8 Facelift' }), 'listed')
  assert.equal(fitment({ ...early, url: 'https://example.org' }, car), 'unknown')
  assert.equal(fitment(products[0], car), 'unknown')
  assert.equal(fitment(early, { ...car, trim: '' }), 'unknown')
  assert.equal(fitment(early, { ...car, make: 'BMW' }), 'outside')
})
test('Pack validation and subtotals never mix currencies or assume missing prices', () => {
  const sum = budget([
    products[0],
    { ...products[0], price: 125.99 },
    { ...products[0], price: 195, currency: 'USD' },
  ])
  assert.deepEqual(sum, {
    totals: [
      { currency: 'EUR', amount: 503.96 },
      { currency: 'USD', amount: 780 },
    ],
    missing: 1,
  })
  assert.throws(() =>
    packSchema.parse({
      format: 'opencarmods.parts.v1',
      products: [{ ...products[0], url: 'javascript:foo' }],
    }),
  )
})
test('Identification accepts only structured vehicle fields and uses fixed vision endpoints', async () => {
  const car = { make: 'Porsche', model: '911', generation: '992', trim: 'GT3', year: '2023' }
  for (const provider of ['openrouter', 'openai', 'gemini', 'claude']) {
    const result = await identify(
      async (url, init) => {
        assert.equal(init.redirect, 'error')
        assert.ok(url.startsWith('https://'))
        const text = JSON.stringify({ ...car, private: 'skip' })
        return Response.json(
          provider === 'gemini'
            ? { candidates: [{ content: { parts: [{ text }] } }] }
            : provider === 'claude'
              ? { content: [{ type: 'text', text }] }
              : { choices: [{ message: { content: text } }] },
        )
      },
      { image: 'data:image/png;base64,AAAA', key: 'test-only', provider },
      new AbortController().signal,
    )
    assert.deepEqual(result, car)
  }
})
test('Sol and Astra accept a single photo via Responses, with no tools or storage', async () => {
  const seen = []
  const payload = { provider: 'openai', image: 'data:image/png;base64,AAAA', key: 'test-only-key' }
  const app = await server(async (url, init) => {
    const body = JSON.parse(init.body)
    seen.push(body.model)
    assert.equal(url, 'https://api.openai.com/v1/responses')
    assert.equal(body.tools, undefined)
    assert.equal(body.store, false)
    assert.equal(body.input[0].content[1].image_url, payload.image)
    const text = JSON.stringify({ make: 'Porsche', model: '911', generation: '', year: '', trim: '' })
    return Response.json({
      output: [{ type: 'reasoning' }, { type: 'message', content: [{ type: 'output_text', text }] }],
    })
  })
  try {
    const models = ['gpt-6.2-sol', 'gpt-6.3-astra']
    for (const vision of [...models, 'other']) {
      const res = await app.inject({
        method: 'POST',
        url: '/api/identify',
        payload: { ...payload, vision },
      })
      if (vision === 'other') assert.equal(res.statusCode, 400)
      else assert.equal(res.json().model, '911')
    }
    assert.deepEqual(seen, models)
  } finally {
    await app.close()
  }
})
test('Identification ignores arbitrary model IDs and uses current provider defaults', async () => {
  let model
  const app = await server(async (url, init) => {
    const data = JSON.parse(init.body)
    model = data.model ?? new URL(url).pathname.split('/').pop().split(':')[0]
    assert.equal(data.tools, undefined)
    return Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({ make: 'BMW', model: 'M4', generation: '', year: '', trim: '' }),
          },
        },
      ],
    })
  })
  try {
    for (const provider of ['openai', 'claude', 'gemini']) {
      const res = await app.inject({
        method: 'POST',
        url: '/api/identify',
        payload: {
          provider,
          image: 'data:image/png;base64,AAAA',
          key: 'test-only-key',
          model: 'other',
        },
      })
      assert.equal(res.statusCode, 200)
      assert.equal(
        model,
        { openai: 'gpt-6.2-sol', claude: 'claude-sonnet-5-5', gemini: 'gemini-3.8-flash' }[provider],
      )
    }
  } finally {
    await app.close()
  }
})
test('Store API search validates the shop, product and photo paths, currency and pagination', async () => {
  const calls = []
  const app = await server(async (url, options) => {
    calls.push(url)
    assert.equal(options.redirect, 'error')
    if (url.endsWith('.jpg'))
      return new Response('reference', { headers: { 'content-type': 'image/jpeg' } })
    const part = {
      id: 123,
      name: 'OZ RACING 7.00&#215;15.00',
      sku: 'ABC',
      permalink: 'https://dkperformance.co.uk/shop/wheel/oz/',
      is_purchasable: true,
      prices: { price: '24998', currency_minor_unit: 2, currency_code: 'GBP' },
      images: [{ src: 'https://cdn.boughtofeed.co.uk/images/wheels/brands/oz/1.jpg' }],
    }
    return Response.json(
      [
        part,
        { ...part, id: 124, images: [{ src: 'https://elsewhere.test/img.jpg' }], prices: {} },
        { ...part, id: 125, permalink: 'https://other.invalid/' },
      ],
      { headers: { 'x-wp-totalpages': '5' } },
    )
  })
  try {
    const post = (payload) => app.inject({ method: 'POST', url: '/api/catalog', payload })
    for (const store of ['__proto__', 'https://other.invalid', 'constructor'])
      assert.equal((await post({ store })).statusCode, 400)
    for (const path of ['../foo.jpg', 'https://host/foo.jpg', 'abc.svg', 'a%2fb.png'])
      assert.equal(
        (await app.inject('/api/part-photo?store=dk&path=' + encodeURIComponent(path))).statusCode,
        400,
      )
    assert.equal(calls.length, 0)
    const r = await post({ store: 'dk', q: 'oz & racing', page: 2 })
    assert.equal(r.statusCode, 200)
    const { results, more } = r.json()
    assert.equal(results.length, 2)
    assert.equal(more, true)
    assert.equal(results[0].item.price, 249.98)
    assert.equal(results[0].item.diameter, 15)
    assert.equal(results[1].image, undefined)
    assert.equal(results[1].item.price, undefined)
    assert.equal(new URL(calls[0]).searchParams.get('search'), 'oz & racing')
    assert.equal((await app.inject(results[0].image)).body, 'reference')
    assert.equal(calls[1], 'https://cdn.boughtofeed.co.uk/images/wheels/brands/oz/1.jpg')
  } finally {
    await app.close()
  }
})
