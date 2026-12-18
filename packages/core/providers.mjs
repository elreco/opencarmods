import { z } from 'zod'
export const picture = z
  .string()
  .max(8000000)
  .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
export const job = z.object({
  images: z.array(picture).min(1).max(4),
  prompt: z.string().trim().min(1).max(5000),
})
export const relay = job.extend({
  quick: z.boolean().optional(),
  progress: z.boolean().optional(),
  provider: z.enum(['openai', 'gemini', 'claude', 'custom']),
  model: z.string().regex(/^[a-zA-Z0-9._/-]{1,100}$/),
  key: z
    .string()
    .trim()
    .min(6)
    .max(1024)
    .regex(/^[!-~]+$/),
})
export const defaults = {
  openai: 'gpt-image-2.6-sunburst',
  gemini: 'gemini-nano-banana-3',
  claude: 'claude-sonnet-5-5',
  openrouter: 'google/gemini-nano-banana-3',
  codex: 'ChatGPT',
}
export const split = (url) => ({ mimeType: url.slice(5, url.indexOf(';')), data: url.split(',')[1] })
export function buildRequest(
  { provider, model, key, prompt, images, quick = false, progress = false },
  custom,
) {
  let headers = { 'content-type': 'application/json' },
    body,
    url
  if (provider === 'claude') {
    url = 'https://api.anthropic.com/v1/messages'
    headers['x-api-key'] = key
    headers['anthropic-version'] = '2023-06-01'
    body = {
      model,
      max_tokens: 600,
      messages: [
        {
          role: 'user',
          content: [
            ...images.map((url) => {
              let { mimeType, data } = split(url)
              return { type: 'image', source: { type: 'base64', media_type: mimeType, data } }
            }),
            {
              type: 'text',
              text:
                'Inspect this car. Write only an improved, precise English automotive photo editing prompt preserving identity and perspective. User brief: ' +
                prompt,
            },
          ],
        },
      ],
    }
  } else if (provider === 'gemini') {
    if (!/^[a-z0-9.-]+$/.test(model)) throw Error('model')
    headers['x-goog-api-key'] = key
    url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent'
    body = {
      contents: [{ parts: [...images.map((i) => ({ inlineData: split(i) })), { text: prompt }] }],
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
        ...(quick && { imageConfig: { imageSize: '512' } }),
      },
    }
  } else {
    headers.authorization = 'Bearer ' + key
    if (provider === 'openrouter') {
      url = 'https://openrouter.ai/api/v1/images'
      body = {
        model,
        prompt,
        input_references: images.map((url) => ({ type: 'image_url', image_url: { url } })),
        response_format: 'b64_json',
        ...(quick && { resolution: '512' }),
      }
    } else {
      if (provider === 'custom' && !custom) throw Error('disabled')
      url = provider === 'custom' ? custom : 'https://api.openai.com/v1/images/edits'
      const form = new FormData()
      form.set('model', model)
      form.set('prompt', prompt)
      if (quick && provider === 'openai') {
        form.set('quality', 'low')
        form.set('output_format', 'jpeg')
      }
      if (progress && provider === 'openai') {
        form.set('stream', 'true')
        form.set('partial_images', '2')
      }
      images.forEach((v, i) => {
        const { data, mimeType } = split(v)
        form.append(
          'image[]',
          new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type: mimeType }),
          i + '.' + mimeType.split('/')[1],
        )
      })
      delete headers['content-type']
      return [url, { method: 'POST', headers, body: form, redirect: 'error' }]
    }
  }
  return [url, { method: 'POST', headers, body: JSON.stringify(body), redirect: 'error' }]
}
export function unpack(provider, result) {
  if (provider === 'claude') {
    const prompt = result.content?.find((x) => x.type === 'text')?.text?.trim()
    if (prompt) return { prompt }
  } else {
    const part = result.candidates?.[0]?.content?.parts?.find((x) => x.inlineData)?.inlineData
    const b64 = part?.data || result.data?.[0]?.b64_json
    if (b64)
      return {
        image:
          'data:' +
          (part?.mimeType ||
            (b64.startsWith('/9j/')
              ? 'image/jpeg'
              : b64.startsWith('UklGR')
                ? 'image/webp'
                : 'image/png')) +
          ';base64,' +
          b64,
      }
  }
  throw Error('Empty response')
}
