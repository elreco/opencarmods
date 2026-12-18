import { defaults } from '../../../packages/core/providers.mjs'
import { models, type Choice, type Provider } from './ai'

type Option = Pick<Choice, 'id' | 'name'>

// These are image-editing models, except for Claude which only refines the brief.
// OpenRouter's public catalog replaces the small built-in list when available.
const builtIn: Record<Exclude<Provider, 'custom' | 'codex'>, Option[]> = {
  openai: [
    { id: 'gpt-image-2.6-flare', name: 'GPT Image 2.6 Flare' },
    { id: 'gpt-image-2.6-sunburst', name: 'GPT Image 2.6 Sunburst' },
    { id: defaults.openai, name: 'GPT Image 2' },
  ],
  gemini: [
    { id: 'gemini-nano-banana-3', name: 'Nano Banana 3' },
    { id: defaults.gemini, name: 'Gemini 3.1 Flash Image' },
    { id: 'gemini-3.1-flash-lite-image', name: 'Gemini 3.1 Flash Lite Image' },
    { id: 'gemini-3-pro-image', name: 'Gemini 3 Pro Image' },
  ],
  claude: [
    { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5' },
    { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5' },
    { id: 'claude-opus-5-5', name: 'Claude Opus 5.5' },
    { id: defaults.claude, name: 'Claude Sonnet 4.6' },
  ],
  openrouter: [
    { id: defaults.openrouter, name: 'Google: Nano Banana 3' },
    { id: 'google/gemini-3.1-flash-image', name: 'Google: Gemini 3.1 Flash Image' },
    { id: 'openai/gpt-image-2.6-flare', name: 'OpenAI: GPT Image 2.6 Flare' },
    { id: 'openai/gpt-image-2.6-sunburst', name: 'OpenAI: GPT Image 2.6 Sunburst' },
  ],
}
export function modelOptions(provider: Provider, catalog: Choice[]): Option[] {
  if (provider === 'codex' || provider === 'custom')
    return [{ id: models[provider], name: models[provider] }]
  if (provider === 'openrouter' && catalog.length) return catalog
  return builtIn[provider]
}
export function modelName(provider: Provider, catalog: Choice[], id = models[provider]) {
  return modelOptions(provider, catalog).find((option) => option.id === id)?.name ?? id
}
