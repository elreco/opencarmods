import type { Provider } from './ai'
export function ProviderMark({ id, model = '' }: { id: Provider; model?: string }) {
  const name = model.startsWith('google/') ? 'gemini' : model.startsWith('openai/') ? 'openai' : id
  if (name === 'custom') return null
  return (
    <img
      className="providerMark"
      alt=""
      aria-hidden
      src={'/providers/' + name + (name === 'gemini' ? '.png' : '.svg')}
    />
  )
}
