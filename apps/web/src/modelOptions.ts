import { editors } from './editors'
import { defaults } from '../../../packages/core/providers.mjs'
import { models, type Choice, type Provider } from './ai'

type Option = Pick<Choice, 'id' | 'name'>

const builtIn: Record<Exclude<Provider, 'custom' | 'codex'>, Option[]> = {
  ...editors,
  claude: [
    { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5' },
    { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5' },
    { id: 'claude-opus-5-5', name: 'Claude Opus 5.5' },
    { id: defaults.claude, name: 'Claude Sonnet 4.6' },
  ],
}
export function modelOptions(provider: Provider, catalog: Choice[]): Option[] {
  if (provider === 'codex' || provider === 'custom')
    return [{ id: models[provider], name: models[provider] }]
  if (provider === 'openrouter' && catalog.length)
    return editors.openrouter.filter((m) => catalog.some((item) => item.id === m.id))
  return builtIn[provider]
}
export function modelName(provider: Provider, catalog: Choice[], id = models[provider]) {
  return modelOptions(provider, catalog).find((option) => option.id === id)?.name ?? id
}
