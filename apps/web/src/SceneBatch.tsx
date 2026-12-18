import { useEffect, useRef, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import type { Choice, Provider } from './ai'
import type { Translate } from './options'
import type { Project } from './storage'
import { sceneOutline } from './Protection'
import { renderScene, scenes } from './Scene'
import { switchVersion, viewsOf, withViews } from './views'

// Only untouched exterior originals are eligible. Never retry a paid edit on mount.
export function unprepared(p: Project) {
  return viewsOf(p).flatMap((v, i) => (!v.interior && v.versions.length === 1 && !v.draft ? [i] : []))
}
export function useSceneBatch(
  t: Translate,
  provider: Provider,
  model: Choice | undefined,
  update: (p: Project) => void,
  wait: (busy: boolean) => void,
  open: (name: string) => void,
) {
  const running = useRef<AbortController | null>(null)
  const [step, report] = useState({ src: '', label: '', error: '' })
  useEffect(() => () => running.current?.abort(), [])
  async function start(project: Project) {
    const id = project.defaultScene
    const targets = unprepared(project)
    if (!id || running.current || !targets.length) return
    const controller = new AbortController()
    const { signal } = controller
    running.current = controller
    wait(true)
    open('prepareViews')
    const all = viewsOf(project)
    const skipped: number[] = []
    let sent = false
    try {
      for (const [j, i] of targets.entries()) {
        const view = all[i]
        const src = view.versions[0].image
        const progress = ' · ' + (j + 1) + '/' + targets.length
        report({ src, label: t('Finding your car', 'Repérage de la voiture') + progress, error: '' })
        let mask: HTMLCanvasElement
        try {
          mask = await sceneOutline(src)
        } catch {
          signal.throwIfAborted()
          skipped.push(i + 1)
          continue
        }
        signal.throwIfAborted()
        report({ src, label: scenes(t)[id][0] + progress, error: '' })
        sent = true
        const result = await renderScene(src, mask, id, t, provider, model, signal)
        signal.throwIfAborted()
        all[i] = switchVersion(
          { ...view, versions: [...view.versions, { ...result, sourceIndex: 0 }] },
          view.versions.length,
        )
        update(withViews(project, all))
      }
      if (skipped.length)
        report((prev) => ({
          ...prev,
          error:
            t(
              'Could not isolate the car. No AI request for views ',
              'Détourage impossible. Aucun envoi à l’IA pour les vues ',
            ) + skipped.join(', '),
        }))
      else open('')
    } catch {
      if (signal.aborted) open('')
      else
        report((prev) => ({
          ...prev,
          error: sent
            ? t(
                'Rendering stopped. Check your connection and credits. Completed views are saved.',
                'Rendu interrompu. Vérifiez la connexion et les crédits. Les vues terminées sont conservées.',
              )
            : t('Could not prepare the views.', 'Préparation impossible.'),
        }))
    } finally {
      running.current = null
      wait(false)
    }
  }
  return { start, step, stop: () => running.current?.abort() }
}

export function SceneBatch({
  t,
  batch,
  close,
}: {
  t: Translate
  batch: ReturnType<typeof useSceneBatch>
  close: () => void
}) {
  const { src, label, error } = batch.step
  return (
    <div className="sceneFlow">
      <div className="scenePhoto">
        <img src={src} alt="" />
        {!error && (
          <div className="previewProcess">
            <div />
            <i />
            <b role="status">
              <LoaderCircle className="rotor" />
              {label}
            </b>
          </div>
        )}
      </div>
      {error ? (
        <>
          <p role="alert">{error}</p>
          <button onClick={close}>{t('View project', 'Voir le projet')}</button>
        </>
      ) : (
        <>
          <small>
            {t(
              'Originals are saved. Stopping cancels the remaining views. The current request may still cost credits.',
              'Les originaux sont conservés. Arrêter annule les vues restantes. La requête en cours peut être facturée.',
            )}
          </small>
          <button onClick={batch.stop}>{t('Stop', 'Arrêter')}</button>
        </>
      )}
    </div>
  )
}
