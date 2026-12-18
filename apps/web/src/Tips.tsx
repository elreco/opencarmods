import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
// Delegation also covers portalled menus. Never show hover UI on touch.
export function Tips() {
  const [hint, set] = useState<{ x: number; y: number; below: boolean; label: string }>()
  useEffect(() => {
    let timer: number, owner: HTMLElement | undefined
    function hide() {
      clearTimeout(timer)
      set(undefined)
      if (owner) {
        owner.removeAttribute('aria-describedby')
        owner = undefined
      }
    }
    function show(event: Event) {
      const el = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-tip]') : null
      if (!el || !el.dataset.tip || el.hasAttribute('aria-describedby') || el.matches(':disabled'))
        return
      if (event instanceof PointerEvent && event.pointerType === 'touch') return
      if (event.type === 'focusin' && !el.matches(':focus-visible')) return
      hide()
      timer = window.setTimeout(() => {
        if (!el.isConnected || !el.matches(':hover,:focus-visible')) return
        const r = el.getBoundingClientRect()
        owner = el
        el.setAttribute('aria-describedby', 'studio-tip')
        set({
          label: el.dataset.tip!,
          x: Math.min(innerWidth - 123, Math.max(123, r.left + r.width / 2)),
          y: r.top < 72 ? r.bottom + 8 : r.top - 8,
          below: r.top < 72,
        })
      }, 420)
    }
    function leave(e: Event) {
      if (
        e.target instanceof Element &&
        e.target.closest('[data-tip]') &&
        !e.target.closest('[data-tip]')!.contains((e as MouseEvent).relatedTarget as Node | null)
      )
        hide()
    }
    const events: Record<string, (e: Event) => void> = {
      pointerover: show,
      focusin: show,
      pointerout: leave,
      focusout: hide,
      pointerdown: hide,
      keydown: hide,
      scroll: hide,
    }
    for (const [k, v] of Object.entries(events)) document.addEventListener(k, v, true)
    window.addEventListener('resize', hide)
    return () => {
      clearTimeout(timer)
      for (const [k, v] of Object.entries(events)) document.removeEventListener(k, v, true)
      window.removeEventListener('resize', hide)
    }
  }, [])
  return hint
    ? createPortal(
        <div
          role="tooltip"
          id="studio-tip"
          style={{
            left: hint.x,
            top: hint.y,
            transform: hint.below ? 'translateX(-50%)' : 'translate(-50%,-100%)',
          }}
        >
          {hint.label}
        </div>,
        document.body,
      )
    : null
}
