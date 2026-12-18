import type { Translate } from './options'
// Keep this list explicit. A reference image input alone does not establish photo-editing support.
const google = [
  { id: 'gemini-nano-banana-3', name: 'Nano Banana 3' },
  { id: 'gemini-3-pro-image', name: 'Gemini 3 Pro Image' },
]
const openai = [
  { id: 'gpt-image-2.6-sunburst', name: 'GPT Image 2.6 Sunburst' },
  { id: 'gpt-image-2.6-flare', name: 'GPT Image 2.6 Flare' },
]
export const editors = {
  openai,
  gemini: google,
  openrouter: [
    ...google.map((m) => ({ ...m, id: 'google/' + m.id })),
    ...openai.map((m) => ({ ...m, id: 'openai/' + m.id })),
  ],
}
export function supported(provider: string, model: string) {
  return (
    !Object.hasOwn(editors, provider) ||
    editors[provider as keyof typeof editors].some((m) => m.id === model)
  )
}
export function purpose(model: string, t: Translate) {
  if (model.endsWith('sunburst')) return t('Fine detail', 'Détails fins')
  if (model.endsWith('flare')) return t('Fast edits', 'Retouche rapide')
  if (model.endsWith('nano-banana-3')) return t('Versatile', 'Polyvalent')
  if (model.endsWith('3-pro-image')) return t('Pro', 'Pro')
  return ''
}
// Standard API output examples checked December 2026. Never apply direct rates to a router.
export function priceNote(provider: string, model: string, t: Translate, rate = '') {
  if (!supported(provider, model))
    return t(
      'Choose a supported photo editor. Your key is saved.',
      'Choisissez un modèle de retouche. Votre clé est conservée.',
    )
  if (provider === 'codex')
    return t('Uses your ChatGPT allowance via Codex.', 'Utilise votre quota ChatGPT via Codex.')
  if (provider === 'openai')
    return t(
      'Variable cost · $30 per 1M image output tokens. Inputs and intermediate frames can add to the total.',
      'Coût variable · 30 $ par million de jetons d’image en sortie. Entrées et images intermédiaires peuvent s’ajouter.',
    )
  if (provider === 'gemini') {
    const pro = model === 'gemini-3-pro-image'
    return t(
      '1K output example · ' +
        (pro ? '$0.134' : '$0.0336') +
        '. Inputs and other resolutions can change the total.',
      'Exemple de sortie 1K · ' +
        (pro ? '0,134 $' : '0,0336 $') +
        '. Entrées et résolution peuvent modifier le total.',
    )
  }
  if (provider === 'openrouter' && rate) return t('Output rate only · ', 'Sortie seule · ') + rate
  return t(
    'Variable price. Check your provider’s rates before sending.',
    'Prix variable. Vérifiez le tarif du fournisseur avant l’envoi.',
  )
}
