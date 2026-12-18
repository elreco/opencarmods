import { demo, uid, type Project } from './storage'
import { readPhoto } from './images'

export async function example(id: 'm4' | '911'): Promise<Project> {
  const car = { ...demo(), id: uid() }
  if (id === '911') return car
  const views = await Promise.all(
    ['three-quarter', 'front', 'rear'].map(async (angle) => {
      const versions = await Promise.all(
        ['before', 'after'].map(async (stage, i) => {
          const file = await fetch('/demo/' + angle + '-' + stage + '.jpg')
          if (!file.ok) throw Error('Demo unavailable')
          const image = await readPhoto(
            new File([await file.blob()], angle + '.jpg', { type: 'image/jpeg' }),
          )
          return { image, name: i ? 'Miami Teal · Bronze' : 'Original', sourceIndex: i ? 0 : undefined }
        }),
      )
      return { versions, index: 1 }
    }),
  )
  return { ...car, ...views[0], title: 'BMW M4 Competition', others: views.slice(1) }
}
