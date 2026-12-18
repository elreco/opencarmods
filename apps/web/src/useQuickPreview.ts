import { useEffect, useMemo, useRef, useState } from 'react'
import { generate, keys, models, type Choice, type Provider } from './ai'
import { composite, hasSelection } from './images'
import { brief, references, type Translate } from './options'
import type { Project, Version } from './storage'

type Preview = { image: string; timing?: { model: string; seconds: number } }
type Scope = {
  uploads: string[]
  protection: string
  last?: string
  results: Map<string, Preview>
}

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
  const model = models[provider]
  const prompt = brief(draft)
  const version = project.versions[project.index]
  // An automatic cutout follows the selected parts. Only the user's own
  // protection changes require consent again. Cache the exact mask per result.
  const signature = JSON.stringify([prompt, lines])
  const protection = JSON.stringify([
    project.draft?.lines ?? [],
    draft.unrestricted,
    draft.flipSide,
    project.vehicle?.protectedAreas,
  ])
  const sessions = useMemo(
    () => new WeakMap<Version, Scope>(),
    [project.id, provider, models[provider], keys[provider]],
  )
  const scope = useMemo<Scope>(() => {
    const uploads = references(draft)
    const previous = sessions.get(version)
    if (
      previous &&
      previous.protection === protection &&
      previous.uploads.length === uploads.length &&
      uploads.every((x, i) => x === previous.uploads[i])
    )
      return previous
    return { uploads, protection, results: new Map<string, Preview>() }
  }, [sessions, version, parts, draft.inspiration, protection])
  const [visible, setVisible] = useState(!document.hidden)
  useEffect(() => {
    const onVisibility = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])
  const [requested, queue] = useState<{ draft: Project['draft']; sessions: typeof sessions }>()
  function request(draft: Project['draft']) {
    queue({ draft, sessions })
  }
  const [permission, authorize] = useState<typeof scope>()
  const [loading, setLoading] = useState(false)
  const [frame, setFrame] = useState<{
    scope: typeof scope
    prompt: string
    image: string
    index: number
  }>()
  const partial = frame?.scope === scope && frame.prompt === signature && loading ? frame : undefined
  const active = useRef<AbortController | null>(null)
  const scheduled = !!requested && requested.draft === project.draft && requested.sessions === sessions
  const auto = enabled && (permission === scope || scheduled)
  useEffect(() => {
    if (requested && !scheduled) queue(undefined)
  }, [requested, scheduled])
  const cached = project.draft?.result ?? (enabled ? scope.results.get(signature) : undefined)
  const image = cached?.image
  useEffect(() => {
    if (image) scope.last = image
  }, [scope, image])
  const previous = enabled && !image && (auto || loading) ? scope.last : undefined

  function stop() {
    scope.last = undefined
    queue(undefined)
    authorize(undefined)
    active.current?.abort()
    active.current = null
    setFrame(undefined)
    setLoading(false)
  }
  useEffect(() => {
    authorize(undefined)
  }, [sessions])
  useEffect(() => {
    setFrame(undefined)
    setLoading(false)
    return () => {
      active.current?.abort()
      active.current = null
    }
  }, [scope])

  async function start(automatic: boolean) {
    if (!enabled || !model || active.current || document.hidden) return
    if (lines.length && !hasSelection(lines)) return stop()
    if (
      !model ||
      (provider === 'openrouter' &&
        (list.find((m) => m.id === model)?.max ?? 4) < 1 + scope.uploads.length)
    )
      return stop()
    queue(undefined)
    sessions.set(version, scope)
    authorize(automatic ? scope : undefined)
    if (cached || scope.results.has(signature)) return
    const ctrl = new AbortController()
    active.current = ctrl
    setFrame(undefined)
    setLoading(true)
    try {
      const result = await generate(
        provider,
        [src, ...references(draft)],
        prompt,
        AbortSignal.any([ctrl.signal, AbortSignal.timeout(310000)]),
        list.find((m) => m.id === model),
        async (image) => {
          if (ctrl.signal.aborted) return
          try {
            const preview = await composite(src, image, lines, true)
            if (!ctrl.signal.aborted)
              setFrame((old) => ({
                scope,
                prompt: signature,
                image: preview,
                index: (old?.index ?? 0) + 1,
              }))
          } catch {
            /* Ignore incomplete intermediate images. The final result is still required. */
          }
        },
      )
      ctrl.signal.throwIfAborted()
      const picture = await composite(src, result.image, lines, false, project.interior)
      ctrl.signal.throwIfAborted()
      if (scope.results.size >= 4) scope.results.delete(scope.results.keys().next().value!)
      scope.results.set(signature, { image: picture, timing: result.timing })
    } catch (error) {
      if (!ctrl.signal.aborted) {
        authorize(undefined)
        const status = (error as Error).message
        notify(
          status === '401' || status === '403'
            ? t('Render denied. Check your API key.', 'Rendu refusé. Vérifiez la clé API.')
            : t(
                'Render failed. Check your model and credits. No automatic retry.',
                'Échec du rendu. Vérifiez le modèle et les crédits. Aucun nouvel essai automatique.',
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
  }, [scope, signature, auto, visible, paused])

  // Never overlap paid edits. While one runs, only the newest brief can be queued.
  useEffect(() => {
    if (!visible || !auto || paused || loading || image) return
    const id = window.setTimeout(
      () => {
        if (!document.hidden) void start(true)
      },
      Math.max(0, due.current - performance.now()),
    )
    return () => window.clearTimeout(id)
  }, [scope, signature, auto, visible, paused, loading, image])
  return { image, previous, timing: cached?.timing, partial, loading, auto, model, start, stop, request }
}
