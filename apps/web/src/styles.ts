import { z } from 'zod'
import { pack, preset } from '../../../packages/core/styles.mjs'
import data from './styles.json'
import type { Build, Translate } from './options'
import type { Vehicle } from './storage'
export type Style = z.infer<typeof preset>
export const builtins = data.map((x) => preset.parse(x))
const files = import.meta.glob('./community/*.json', { eager: true, import: 'default' })
export const contributed = Object.values(files).flatMap((v) => pack.parse(v).styles)
export const styleKey = 'opencarmods.styles.v1'
export function personal(): Style[] {
  try {
    return pack.parse(JSON.parse(localStorage.getItem(styleKey) || '')).styles
  } catch {
    return []
  }
}
export const features = (t: Translate) => [
  t('Paint', 'Peinture'),
  t('Livery', 'Livrée'),
  t('Wheels', 'Jantes'),
  t('Body kit', 'Kit carrosserie'),
  t('Ride height', 'Hauteur'),
  t('Overall style', 'Style global'),
]
export function transfer(draft: Build, image: string, features: number[]) {
  const full = features.includes(5)
  const replace = (k: number) => full || features.includes(k)
  const mods = { ...draft.mods }
  for (const k of Object.keys(mods)) if (replace(+k)) delete mods[+k]
  const parts = draft.parts.filter(
    (p) =>
      !full &&
      !(p.target === 1 && replace(2)) &&
      !(p.target === 13 && (replace(0) || replace(1))) &&
      !(p.target >= 2 && p.target <= 6 && replace(3)),
  )
  return {
    mods,
    parts,
    style: undefined,
    refinements: full ? undefined : draft.refinements,
    inspiration: { features, image },
  }
}
export function recommend(v: Vehicle | undefined, t: Translate) {
  const text = [v?.make, v?.model, v?.generation, v?.trim].join(' ').toLowerCase()
  if (v?.year && +v.year < 1996)
    return {
      indices: [7, 0, 6],
      reason: t('Period details with modern finishes', 'Détails d’époque et finitions modernes'),
    }
  if (/taycan|tesla|ioniq|electric|e-tron|id\.\d|i4\b/.test(text))
    return {
      indices: [6, 8, 4],
      reason: t('Clean lines and aerodynamic wheels', 'Lignes épurées et jantes aérodynamiques'),
    }
  if (/subaru|impreza|wrx|evo\b|yaris|quattro|defender|bronco/.test(text))
    return {
      indices: [5, 3, 1],
      reason: t('Gravel and competition styles', 'Préparations terre et compétition'),
    }
  if (/honda|mazda|nissan|toyota|mitsubishi|lexus|suzuki/.test(text))
    return { indices: [3, 2, 0], reason: t('Japanese street influences', 'Inspirations japonaises') }
  if (/\bm[23456]\b|amg|911|cayman|corvette|gti|rs\d|type r/.test(text))
    return {
      indices: [1, 0, 4],
      reason: t('Performance and track-inspired looks', 'Préparations sport et circuit'),
    }
  if (/bentley|mercedes|rolls.royce|jaguar|audi|bmw|porsche/.test(text))
    return {
      indices: [6, 4, 0],
      reason: t('Touring and refined finishes', 'Grand tourisme et finitions raffinées'),
    }
  return {
    indices: [0, 2, 4],
    reason: t('Street and factory-inspired looks', 'Styles urbains et sport d’origine'),
  }
}
export const fromStyle = ({ mods, refinements, name }: Style) => ({
  mods,
  refinements,
  style: name,
  parts: [],
  lines: [],
})
