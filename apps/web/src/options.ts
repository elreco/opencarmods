import {
  PaintBucket,
  Layers3,
  CircleDot,
  CarFront,
  ArrowDownUp,
  Lightbulb,
  SlidersHorizontal,
  Box,
  Sparkles,
} from 'lucide-react'
export type Translate = (en: string, fr: string) => string
export const colors = [
  '#F6F6F4',
  '#ADB2B8',
  '#62666B',
  '#1E2023',
  '#C11827',
  '#FF6118',
  '#FFCC21',
  '#B4E034',
  '#19805D',
  '#00ABB5',
  '#208AFF',
  '#1640AA',
  '#282C53',
  '#7845D8',
  '#DB4A91',
  '#DEAB77',
  '#92673D',
  '#594438',
]
export const names = [
  'Arctic White',
  'GT Silver',
  'Graphite',
  'Jet Black',
  'Guards Red',
  'Lava Orange',
  'Racing Yellow',
  'Acid Green',
  'Emerald Green',
  'Miami Teal',
  'Shark Blue',
  'Cobalt Blue',
  'Midnight',
  'Ultra Violet',
  'Ruby Star',
  'Champagne',
  'Bronze',
  'Mocha',
]
export const categories = (t: Translate) => [
  {
    name: t('Paint', 'Peinture'),
    heading: t('Body paint', 'Peinture'),
    icon: PaintBucket,
    options: [
      t('Gloss', 'Brillant'),
      t('Metallic', 'Métallisé'),
      t('Matte', 'Mat'),
      t('Satin', 'Satiné'),
      t('Pearl', 'Nacré'),
      t('Chrome', 'Chrome'),
    ],
  },
  {
    name: t('Wrap', 'Covering'),
    heading: t('Wrap & livery', 'Covering'),
    icon: Layers3,
    options: [
      t('Racing stripes', 'Bandes sport'),
      t('Carbon fiber', 'Carbone'),
      t('Camo', 'Camouflage'),
      t('Gradient', 'Dégradé'),
      t('Track livery', 'Livrée circuit'),
      t('Two-tone', 'Bicolore'),
    ],
  },
  {
    name: t('Wheels', 'Jantes'),
    heading: t('Wheels & tires', 'Roues et pneus'),
    icon: CircleDot,
    options: [
      t('Five spoke', '5 branches'),
      t('Multi-spoke', 'Multibranches'),
      t('Mesh', 'Maillage'),
      t('Aero disc', 'Disque aéro'),
      t('Deep dish', 'Déport large'),
      t('Forged Y', 'Y forgé'),
    ],
  },
  {
    name: t('Body kit', 'Kit carros.'),
    heading: t('Body kit', 'Kit carrosserie'),
    icon: CarFront,
    options: [
      t('Widebody', 'Kit large'),
      t('Rear wing', 'Aileron'),
      t('Splitter', 'Lame avant'),
      t('Side skirts', 'Bas de caisse'),
      t('Diffuser', 'Diffuseur'),
      t('Bumpers', 'Pare-chocs'),
    ],
  },
  {
    name: t('Stance', 'Hauteur'),
    heading: t('Suspension', 'Suspension'),
    icon: ArrowDownUp,
    options: [
      t('Lowered', 'Abaissé'),
      t('Lifted', 'Rehaussé'),
      t('Air ride', 'Pneumatique'),
      t('Track setup', 'Circuit'),
    ],
  },
  {
    name: t('Lights', 'Feux'),
    heading: t('Lighting', 'Éclairage'),
    icon: Lightbulb,
    options: [
      t('LED signature', 'Signature LED'),
      t('Halo rings', 'Anneaux'),
      t('Smoked lights', 'Feux fumés'),
      t('Rear lights', 'Feux arrière'),
      t('Fog lights', 'Antibrouillards'),
      t('Underglow', 'Néons'),
    ],
  },
  {
    name: t('Details', 'Détails'),
    heading: t('Details', 'Détails'),
    icon: SlidersHorizontal,
    options: [
      t('Window tint', 'Vitres teintées'),
      t('Calipers', 'Étriers'),
      t('Black trim', 'Déchromage'),
      t('Exhaust', 'Échappement'),
      t('Mirrors', 'Rétroviseurs'),
      t('Roof', 'Toit'),
    ],
  },
  { name: t('Parts', 'Pièces'), heading: t('Custom parts', 'Pièces réelles'), icon: Box, options: [] },
  { name: 'Prompt', heading: t('AI prompt', 'Consigne IA'), icon: Sparkles, options: [] },
]
export const brief = (
  category: number,
  option: number,
  hex: string,
  amount: number,
  camber: number,
  note: string,
  refs: number,
) => {
  const c = categories((a) => a)[category]
  const mods = [
    hex + ' ' + c.options[option] + ' finish on painted body panels only',
    c.options[option] + ' vinyl wrap in ' + hex,
    c.options[option] + ' ' + amount + ' inch rims in ' + hex + ' with matching low-profile tires',
    c.options[option],
    c.options[option] +
      ' visual ride height change of ' +
      amount +
      ' mm with ' +
      camber +
      ' degrees camber',
    c.options[option] + ' in ' + hex,
    c.options[option] + ' in ' + hex,
    'Install the exact pictured part(s) respecting fit, material, scale and orientation.',
    '',
  ][category]
  return [
    'Photorealistic edit of the FIRST photograph. Modify only the requested vehicle features.',
    mods,
    note,
    refs ? 'Use subsequent images only as part or styling references.' : '',
    'Keep this exact vehicle, proportions, viewpoint, lens, cropping, location, lighting, background, people, badges, plate and all untouched parts unchanged. Match realistic reflections, shadows and perspective. No text overlays. Return one full photo.',
  ]
    .filter(Boolean)
    .join(' ')
}
