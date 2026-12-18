import { unpack } from '../../packages/core/providers.mjs'

// Forward only validated edit images. Provider diagnostics and metadata stay out of the stream.
export async function* frames(body) {
  const decoder = new TextDecoder()
  let pending = '',
    count = 0
  for await (const chunk of body) {
    pending += decoder.decode(chunk, { stream: true })
    if (pending.length > 16000000) throw Error('Oversized frame')
    const lines = pending.split('\n')
    pending = lines.pop()
    for (const line of lines) {
      if (!line.startsWith('data:')) continue
      const value = line.slice(5).trim()
      if (!value || value === '[DONE]') continue
      const event = JSON.parse(value)
      const done = event.type === 'image_edit.completed'
      if (!done && event.type !== 'image_edit.partial_image') continue
      if (!done && ++count > 2) continue
      const b64 = event.b64_json
      if (typeof b64 !== 'string' || !/^[a-zA-Z0-9+/]+={0,2}$/.test(b64)) throw Error('Invalid frame')
      const { image } = unpack('openai', { data: [{ b64_json: b64 }] })
      yield JSON.stringify({ image, done }) + '\n'
      if (done) return
    }
  }
}
