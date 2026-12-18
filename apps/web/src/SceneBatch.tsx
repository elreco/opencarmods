import { useEffect, useRef } from 'react'
import type { ShowJob } from './stageJob'
import type { Choice, Provider } from './ai'
import type { Translate } from './options'
import type { Project } from './storage'
import { renderScene, scenes } from './Scene'
import { switchVersion, viewsOf, withViews } from './views'

// Only untouched originals are eligible. Never retry a paid edit on mount.
export function unprepared(p: Project) {
  return viewsOf(p).flatMap((v, i) => (v.versions.length === 1 && !v.draft ? [i] : []))
}
export function useSceneBatch(
  t: Translate,
  provider: Provider,
  model: Choice | undefined,
  update: (p: Project) => void,
  wait: (busy: boolean) => void,
  open: (name: string) => void,
  stage: ShowJob,
  notify: (message: string) => void,
) {
  const running = useRef<AbortController | null>(null)
  useEffect(() => () => running.current?.abort(), [])
  async function start(project: Project) {
    const id = project.defaultScene
    const targets = unprepared(project)
    if (!id || running.current || !targets.length) return
    const controller = new AbortController()
    const { signal } = controller
    running.current = controller
    wait(true)
    open('')
    const all = viewsOf(project)
    try {
      for (const [j, i] of targets.entries()) {
        const view = all[i]
        const src = view.versions[0].image
        const progress = ' · ' + (j + 1) + '/' + targets.length
        signal.throwIfAborted()
        stage({ src, label: scenes(t)[id][0] + progress, cancel: () => controller.abort() })
        const result = await renderScene(src, null, id, t, provider, model, signal, view.interior)
        signal.throwIfAborted()
        const next = { ...view, versions: [...view.versions, { ...result, sourceIndex: 0 }] }
        all[i] = switchVersion(next, view.versions.length)
        update(withViews(project, all))
        signal.throwIfAborted()
      }
    } catch {
      if (!signal.aborted)
        notify(
          t(
            'Rendering stopped. Check your connection and credits. Completed views are saved.',
            'Rendu interrompu. Vérifiez la connexion et les crédits. Les vues terminées sont conservées.',
          ),
        )
    } finally {
      stage()
      running.current = null
      wait(false)
    }
  }
  return { start }
}
