import { extractViews, isMovie } from './viewVideo'
import type { Project, View } from './storage'
import type { Translate } from './options'
import { cabinScores } from './detect'
import { readPhoto } from './images'

export const positions = (t: Translate) => [
  t('Front', 'Avant'),
  t('Front left', 'Avant gauche'),
  t('Left side', 'Profil gauche'),
  t('Rear left', 'Arrière gauche'),
  t('Rear', 'Arrière'),
  t('Rear right', 'Arrière droit'),
  t('Right side', 'Profil droit'),
  t('Front right', 'Avant droit'),
]
export const viewLabel = (v: View, i: number, t: Translate) =>
  v.interior
    ? t('Interior ', 'Habitacle ') + (i + 1)
    : v.angle === undefined
      ? t('View ', 'Vue ') + (i + 1)
      : positions(t)[v.angle]

// Keep the active view at the root for existing studio tools and single-photo projects.
export function viewsOf(p: Project): View[] {
  const { interior, angle, versions, index, configurations, protectedIndex, drafts, draft } = p
  const all = [...(p.others ?? [])]
  all.splice(p.activeView ?? 0, 0, {
    interior,
    angle,
    versions,
    index,
    configurations,
    protectedIndex,
    drafts,
    draft,
    areas: p.vehicle?.protectedAreas,
  })
  return all
}
export function withViews(p: Project, all: View[], active = p.activeView ?? 0): Project {
  const { interior, angle, versions, index, configurations, protectedIndex, drafts, draft, areas } =
    all[active]
  return {
    ...p,
    interior,
    angle,
    versions,
    index,
    configurations,
    protectedIndex,
    drafts,
    draft,
    vehicle: p.vehicle ? { ...p.vehicle, protectedAreas: areas } : undefined,
    activeView: active,
    others: all.filter((_, i) => i !== active),
    updated: Date.now(),
  }
}
export const newView = (image: string, angle?: number): View => ({
  index: 0,
  versions: [{ name: 'Original', image }],
  angle,
})
export const selectedImage = (view: View) => view.versions[view.index].image
export const photoAccept =
  'image/jpeg,image/webp,image/png,image/avif,image/heic,image/heif,.heic,.heif,video/mp4,video/webm,video/quicktime'
export async function collect(files: File[], room: number, signal: AbortSignal) {
  if (files.length === 1 && isMovie(files[0]))
    return (await extractViews(files[0], room, signal)).map((image) => newView(image))
  if (files.length > room || files.some(isMovie)) throw Error('count')
  const views: View[] = []
  for (const file of files) {
    signal.throwIfAborted()
    views.push(newView(await readPhoto(file)))
  }
  signal.throwIfAborted()
  const scores = await cabinScores(
    views.map((v) => v.versions[0].image),
    signal,
  )
  signal.throwIfAborted()
  return views.map((v, i) => ({ ...v, interior: scores[i] >= 0.86 }))
}
export function switchVersion<P extends View>(p: P, index: number): P {
  if (index === p.index || !p.versions[index]) return p
  const drafts = { ...p.drafts }
  if (p.draft) drafts[p.index] = p.draft
  else delete drafts[p.index]
  const draft = drafts[index]
  delete drafts[index]
  return { ...p, index, drafts, draft }
}
