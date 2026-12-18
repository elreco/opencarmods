import { buildRequest, defaults, unpack } from '../../../packages/core/providers.mjs'
import { resize } from './images'
export type Provider = keyof typeof defaults | 'custom'
export const providers: Record<Provider, string> = {
  openrouter: 'OpenRouter',
  openai: 'OpenAI',
  gemini: 'Google Gemini',
  codex: 'ChatGPT · Codex',
  claude: 'Claude',
  custom: 'Custom API',
}
export const keys: Partial<Record<Provider, string>> = {}
export const models = { ...defaults, custom: '' }
export const bridge = 'http://127.0.0.1:49381'
const root = 'https://openrouter.ai/api/v1'
const binary = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
export async function authorize(model: string) {
  const verifier = binary(crypto.getRandomValues(new Uint8Array(48)))
  sessionStorage.setItem('verifier', verifier)
  sessionStorage.setItem('openrouterModel', model)
  const challenge = binary(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))),
  )
  location.assign(
    'https://openrouter.ai/auth?' +
      new URLSearchParams({
        callback_url: location.origin + '/',
        code_challenge: challenge,
        code_challenge_method: 'S256',
      }),
  )
}
export async function callback() {
  const code = new URLSearchParams(location.search).get('code'),
    verifier = sessionStorage.getItem('verifier')
  if (!code || !verifier) return false
  history.replaceState(null, '', '/')
  sessionStorage.removeItem('verifier')
  const selected = sessionStorage.getItem('openrouterModel')
  sessionStorage.removeItem('openrouterModel')
  const r = await fetch(root + '/auth/keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, code_verifier: verifier, code_challenge_method: 'S256' }),
  })
  const { key } = await r.json()
  if (!key) throw Error()
  if (selected) models.openrouter = selected
  keys.openrouter = key
  return true
}
export type Choice = { id: string; name: string; max: number; cost?: number; ratios: string[] }
export async function catalog(): Promise<Choice[]> {
  const r = await fetch(root + '/images/models', { signal: AbortSignal.timeout(10000) })
  if (!r.ok) throw Error('Catalog unavailable')
  const { data } = await r.json()
  return data
    .filter(
      (m: any) =>
        m.architecture?.input_modalities?.includes('image') &&
        m.supported_parameters?.input_references?.max > 0 &&
        m.input_image_role !== 'reference',
    )
    .map((m: any) => ({
      id: m.id,
      name: m.name || m.id,
      max: m.supported_parameters.input_references.max,
      cost: Number(m.pricing?.image),
      ratios: m.supported_parameters.aspect_ratio?.values || [],
    }))
    .sort((a: Choice, b: Choice) => a.name.localeCompare(b.name))
}
export async function estimate(model: string) {
  const response = await fetch(root + '/images/models/' + model + '/endpoints')
  const { endpoints } = await response.json()
  const prices = (endpoints || [])
    .flatMap((point: any) => point.pricing || [])
    .filter((rate: any) => rate.billable === 'output_image')
  const price = prices[0]
  if (!price) return ''
  return (
    '$' +
    Number(price.cost_usd).toLocaleString('en', { maximumFractionDigits: 9 }) +
    ' / ' +
    String(price.unit)
  )
}
export function previewModel(provider: Provider, selected = models[provider]) {
  if (provider === 'openai' && selected.startsWith('gpt-image-')) return selected
  if (provider === 'gemini') return 'gemini-3.1-flash-image'
  if (provider === 'openrouter') return 'google/gemini-3.1-flash-image'
}
export async function generate(
  provider: Provider,
  sources: string[],
  prompt: string,
  signal: AbortSignal,
  choice?: Choice,
  quick = false,
) {
  const key = keys[provider],
    model = quick ? previewModel(provider) : models[provider]
  if (!model) throw Error('Unsupported model')
  const pics = await Promise.all(
    sources.map((s, i) => resize(s, quick ? (i ? 640 : 960) : i ? 1024 : 1800)),
  )
  const images = pics.map((c) => c.toDataURL('image/jpeg', quick ? 0.88 : 0.95))
  const body = { key, provider, model, images, prompt, ...(quick && { quick }) }
  let url = '/api/edit',
    init: RequestInit = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }
  if (provider === 'codex') {
    url = bridge + '/edit'
    init.headers = { ...init.headers, authorization: 'Bearer ' + key }
    init.body = JSON.stringify({ prompt, images })
  } else if (provider === 'openrouter') {
    const [target, options] = buildRequest(body, undefined) as [string, RequestInit]
    url = target
    init = options
    if (choice?.ratios.length) {
      const dist = (s: string) => {
        const [w, h] = s.split(':').map(Number)
        return Math.abs(w / h - pics[0].width / pics[0].height)
      }
      const ratio = choice.ratios.slice().sort((a, b) => dist(a) - dist(b))[0]
      init.body = JSON.stringify({ ...JSON.parse(String(init.body)), aspect_ratio: ratio })
    }
  }
  const response = await fetch(url, { ...init, signal })
  if (!response.ok) throw Error(String(response.status))
  const data = await response.json()
  return provider === 'openrouter' ? unpack(provider, data) : data
}
