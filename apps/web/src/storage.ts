import { recipe } from '../../../packages/core/styles.mjs'
import type { Build } from './options'
import type { Stroke } from './images'
import Dexie, { type Table } from 'dexie'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { z } from 'zod'
import { productSchema, vehicleSchema } from '../../../packages/core/parts.mjs'
export type Product = z.infer<typeof productSchema>
export type Vehicle = z.infer<typeof vehicleSchema>
import { create } from 'zustand'
import i18next from 'i18next'
const version = z.object({
  image: z
    .string()
    .max(32000000)
    .regex(/^(?:data:image\/(?:jpeg|webp|png);base64,[a-zA-Z0-9+/]+=*|\/(?:gt3|wheels|silver)\.webp)$/),
  name: z.string().max(120),
  favorite: z.boolean().optional(),
  redacted: z.boolean().optional(),
  recipe: recipe.optional(),
  sceneId: z.number().int().min(1).max(4).optional(),
  lookId: z.string().uuid().optional(),
  timing: z.object({ model: z.string().max(130), seconds: z.number().positive().max(86400) }).optional(),
  products: z.array(productSchema).max(3).optional(),
  sourceIndex: z.number().int().nonnegative().optional(),
  prompt: z.string().max(6000).optional(),
})
export const maxViews = 12
const view = z.object({
  interior: z.boolean().optional(),
  angle: z.number().int().min(0).max(7).optional(),
  protectedIndex: z.number().int().min(0).max(99).optional(),
  configurations: z
    .array(
      z.object({
        name: z.string().min(1).max(64),
        source: z.number().int().min(0).max(99),
        build: recipe,
      }),
    )
    .max(32)
    .optional(),
  versions: z.array(version).min(1).max(100),
  index: z.number().int().nonnegative(),
})
const otherView = view
  .extend({ areas: vehicleSchema.shape.protectedAreas })
  .refine((v) => v.index < v.versions.length)
const schema = view
  .extend({
    format: z.literal(1),
    sceneSelectionFixed: z.boolean().optional(),
    defaultScene: z.number().int().min(1).max(4).optional(),
    activeView: z
      .number()
      .int()
      .min(0)
      .max(maxViews - 1)
      .optional(),
    others: z
      .array(otherView)
      .max(maxViews - 1)
      .optional(),
    vehicle: vehicleSchema.optional(),
    shopping: z.array(productSchema).max(200).optional(),
    title: z.string().max(128),
  })
  .refine((v) => v.index < v.versions.length && (v.activeView ?? 0) <= (v.others?.length ?? 0))
export type Version = z.infer<typeof version>
type Draft = Build & {
  result?: { image: string; timing?: Version['timing'] }
  lines: Stroke[]
  unrestricted?: boolean
  flipSide?: boolean
}
export type View = z.infer<typeof otherView> & { draft?: Draft; drafts?: Record<number, Draft> }
export type Project = Omit<z.infer<typeof schema>, 'others'> & {
  others?: View[]
  id: string
  favorite: boolean
  updated: number
  partPhotos?: Record<string, string>
  draft?: Draft
  drafts?: Record<number, Draft>
}
export const demo = (): Project => ({
  format: 1,
  id: 'demo',
  title: 'Porsche 911 GT3',
  index: 2,
  versions: [
    { image: '/silver.webp', name: 'Original' },
    { image: '/wheels.webp', name: 'Cobalt Blue' },
    { image: '/gt3.webp', name: 'Lava Orange' },
  ],
  favorite: false,
  updated: Date.now(),
})
export const uid = () => crypto.randomUUID()
const db = new Dexie('OpenCarMods') as Dexie & { projects: Table<Project, string> }
db.version(1).stores({ projects: 'id,updated' })
export const projects = db.projects

// Old automatic batches left the original active after an inconclusive outline check.
// Repair only unedited two-version pairs once. Respect later manual choices.
function restoreSceneSelection(p: Project) {
  if (!p.defaultScene || p.sceneSelectionFixed) return p
  for (const v of [p, ...(p.others ?? [])]) {
    if (
      !v.interior &&
      v.index === 0 &&
      !v.draft &&
      !Object.keys(v.drafts ?? {}).length &&
      v.versions.length === 2 &&
      v.versions[1].sourceIndex === 0 &&
      v.versions[1].sceneId === p.defaultScene
    )
      v.index = 1
  }
  p.sceneSelectionFixed = true
  return p
}
projects.hook('reading', (p) => p && restoreSceneSelection(p))
const lang = localStorage.getItem('language') || 'en'
i18next.init({
  lng: lang,
  resources: { en: { translation: {} }, fr: { translation: {} } },
  fallbackLng: 'en',
  initAsync: false,
})
export const useLang = create<{ fr: boolean; toggle: () => void }>((set) => ({
  fr: lang === 'fr',
  toggle: () =>
    set((s) => {
      const code = s.fr ? 'en' : 'fr'
      localStorage.setItem('language', code)
      i18next.changeLanguage(code)
      return { fr: !s.fr }
    }),
}))
export function archive(p: Project) {
  const data = strToU8(JSON.stringify(schema.parse(p)))
  if (data.length > 100_000_000) throw Error('100 MB')
  return new Blob([new Uint8Array(zipSync({ 'project.json': data }, { level: 0 }))], {
    type: 'application/zip',
  })
}
export async function restore(file: File): Promise<Project> {
  if (file.size > 101_000_000) throw Error()
  const contents = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (e) => e.name === 'project.json' && e.compression === 0 && e.size <= 100_000_000,
  })
  if (!contents['project.json']) throw Error()
  return restoreSceneSelection({
    ...schema.parse(JSON.parse(strFromU8(contents['project.json']))),
    id: uid(),
    favorite: false,
    updated: Date.now(),
  })
}
