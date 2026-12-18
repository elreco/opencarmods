import { useEffect, useMemo, useRef, useState } from 'react'
import { generate, keys, models, previewModel, type Choice, type Provider } from './ai'
import { composite, hasSelection } from './images'
import { brief, references, type Translate } from './options'
import type { Project } from './storage'

export function useQuickPreview({
  project,
  provider,
  draft,
  enabled,
  paused,
  list,
  t,
  notify,
}: {
  project: Project
  provider: Provider
  draft: NonNullable<Project['draft']>
  enabled: boolean
  paused: boolean
  list: Choice[]
  t: Translate
  notify: (message: string) => void
}) {
  const src = project.versions[project.index].image
  const { parts, lines } = draft
  const model = previewModel(provider)
  const prompt = brief(draft)
  // Consent and cache are deliberately scoped to one set of uploads and one connection.
  const scope = useMemo(
    () => new Map<string, { image: string; timing?: { model: string; seconds: number } }>(),
    [
      project.id,
      project.index,
      src,
      parts,
      draft.inspiration,
      lines,
      provider,
      models[provider],
      keys[provider],
    ],
  )
  const [permission, authorize] = useState<typeof scope>()
  const [loading, setLoading] = useState(false)
  const [frame, setFrame] = useState<{
    scope: typeof scope
    prompt: string
    image: string
    index: number
  }>()
  const partial = frame?.scope === scope && frame.prompt === prompt && loading ? frame : undefined
  const active = useRef<AbortController | null>(null)
  const auto = enabled && permission === scope
  const cached = enabled ? scope.get(prompt) : undefined
  const image = cached?.image

  function stop() {
    authorize(undefined)
    active.current?.abort()
    active.current = null
    setFrame(undefined)
    setLoading(false)
  }
  useEffect(() => {
    stop()
    return () => {
      active.current?.abort()
    }
  }, [scope, enabled])

  async function start(automatic: boolean) {
    if (!enabled || !model || active.current || scope.has(prompt)) return
    if (lines.length && !hasSelection(lines)) return stop()
    const ctrl = new AbortController()
    active.current = ctrl
    authorize(automatic ? scope : undefined)
    setFrame(undefined)
    setLoading(true)
    try {
      const result = await generate(
        provider,
        [src, ...references(draft)],
        prompt,
        AbortSignal.any([ctrl.signal, AbortSignal.timeout(180000)]),
        list.find((m) => m.id === model),
        true,
        async (image) => {
          if (ctrl.signal.aborted) return
          try {
            const preview = await composite(src, image, lines, true)
            if (!ctrl.signal.aborted)
              setFrame((old) => ({ scope, prompt, image: preview, index: (old?.index ?? 0) + 1 }))
          } catch {
            /* Ignore incomplete intermediate images. The final result is still required. */
          }
        },
      )
      ctrl.signal.throwIfAborted()
      const picture = await composite(src, result.image, lines, true)
      ctrl.signal.throwIfAborted()
      if (scope.size >= 4) scope.delete(scope.keys().next().value!)
      scope.set(prompt, { image: picture, timing: result.timing })
    } catch (error) {
      if (!ctrl.signal.aborted) {
        authorize(undefined)
        const status = (error as Error).message
        notify(
          status === '401' || status === '403'
            ? t('Preview denied. Check your API key.', 'Aperçu refusé. Vérifiez la clé API.')
            : t(
                'Preview failed. Check your model and credits. No automatic retry.',
                'Échec de l’aperçu. Vérifiez le modèle et les crédits. Aucun nouvel essai automatique.',
              ),
        )
      }
    } finally {
      if (active.current === ctrl) {
        active.current = null
        setFrame(undefined)
        setLoading(false)
      }
    }
  }

  // Count time spent waiting on an earlier edit towards the pause between selections.
  const due = useRef(0)
  useEffect(() => {
    due.current = performance.now() + 1200
  }, [scope, prompt, auto, paused])

  // Never overlap paid edits. While one runs, only the newest brief can be queued.
  useEffect(() => {
    if (!auto || paused || loading || image) return
    const id = window.setTimeout(
      () => {
        if (!document.hidden) void start(true)
        else stop()
      },
      Math.max(0, due.current - performance.now()),
    )
    return () => window.clearTimeout(id)
  }, [scope, prompt, auto, paused, loading, image])
  return { image, timing: cached?.timing, partial, loading, auto, model, start, stop }
}
