import { useEffect, useRef, useState, type RefObject } from 'react'
import type { Translate } from './options'
import { isMovie } from './viewVideo'

export const pasteKey = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'

export function selectionError(files: File[], room: number, t: Translate) {
  if (files.some((f) => /\.opencarmods$/i.test(f.name)))
    return t(
      'Open saved projects from New project.',
      'Ouvrez vos projets sauvegardés depuis Nouveau projet.',
    )
  if (!room) return t('All 12 views are in use.', 'Les 12 vues sont déjà utilisées.')
  if (files.some(isMovie)) {
    if (files.length > 1)
      return t(
        'Choose photos or one video at a time.',
        'Choisissez des photos ou une seule vidéo à la fois.',
      )
    if (room < 2) return t('A video needs two free views.', 'Une vidéo nécessite deux vues libres.')
  }
  if (files.length > room)
    return room === 1
      ? t('One view left. Choose a single photo.', 'Une vue restante. Choisissez une seule photo.')
      : t(
          `Choose up to ${room} photos. No files added.`,
          `Choisissez jusqu’à ${room} photos. Aucun ajout effectué.`,
        )
  return ''
}

function editable(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.matches('input, textarea, select'))
  )
}

// Only the active destination receives media. Radix dialogs live outside the studio DOM.
export function useMediaInput(
  enabled: boolean,
  picker: RefObject<HTMLInputElement | null>,
  receive: (files: File[]) => void,
  report: (message: string) => void,
  t: Translate,
) {
  const [dragging, drag] = useState(false)
  const request = useRef(0)
  useEffect(() => {
    if (!enabled) drag(false)
    return () => {
      request.current++
    }
  }, [enabled])

  useEffect(() => {
    function over(e: DragEvent) {
      if (!e.dataTransfer?.types.includes('Files')) return
      e.preventDefault()
      if (!enabled) return
      e.dataTransfer.dropEffect = 'copy'
      drag(true)
    }
    function leave(e: DragEvent) {
      if (!e.relatedTarget) drag(false)
    }
    function drop(e: DragEvent) {
      drag(false)
      if (!e.dataTransfer?.files.length) return
      if (!enabled && e.target instanceof HTMLInputElement && e.target.type === 'file') return
      e.preventDefault()
      if (enabled) receive(Array.from(e.dataTransfer.files))
    }
    function clipboard(e: ClipboardEvent) {
      if (!enabled || e.defaultPrevented || !e.clipboardData?.files.length) return
      if (editable(e.target) && e.clipboardData.types.includes('text/plain')) return
      e.preventDefault()
      receive(Array.from(e.clipboardData.files))
    }
    function shortcut(e: KeyboardEvent) {
      if (!enabled || editable(e.target) || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'o')
        return
      e.preventDefault()
      picker.current?.click()
    }
    window.addEventListener('dragover', over)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    window.addEventListener('paste', clipboard)
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('dragover', over)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
      window.removeEventListener('paste', clipboard)
      window.removeEventListener('keydown', shortcut)
    }
  })

  async function paste() {
    if (!enabled) return
    const id = ++request.current
    try {
      const files: File[] = []
      for (const entry of await navigator.clipboard.read()) {
        const type = entry.types.find((type) => type.startsWith('image/'))
        if (type) files.push(new File([await entry.getType(type)], 'pasted-image', { type }))
      }
      if (request.current !== id) return
      if (files.length) receive(files)
      else report(t('Copy an image first.', 'Copiez d’abord une image.'))
    } catch {
      if (request.current === id)
        report(
          t(
            `Clipboard unavailable. Use ${pasteKey} + V or choose a file.`,
            `Presse-papiers inaccessible. Utilisez ${pasteKey} + V ou choisissez un fichier.`,
          ),
        )
    }
  }
  return { dragging, paste }
}
