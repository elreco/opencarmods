import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

type Hint = { owner: HTMLElement; label: string }
const tipId = 'studio-tip'

function Bubble({ owner, label }: Hint) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    const r = owner.getBoundingClientRect()
    const w = el.offsetWidth,
      h = el.offsetHeight
    const x = r.left + (r.width - w) / 2
    const above = r.top - 8 - h,
      below = r.bottom + 8
    const y = above >= 6 || below + h > innerHeight - 6 ? above : below
    el.style.left = Math.max(6, Math.min(x, innerWidth - w - 6)) + 'px'
    el.style.top = Math.max(6, Math.min(y, innerHeight - h - 6)) + 'px'
    const getIds = () => (owner.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean)
    owner.setAttribute('aria-describedby', [...getIds(), tipId].join(' '))
    return () => {
      const remaining = getIds().filter((id) => id !== tipId)
      if (remaining.length) owner.setAttribute('aria-describedby', remaining.join(' '))
      else owner.removeAttribute('aria-describedby')
    }
  }, [owner, label])
  return createPortal(
    <div role="tooltip" ref={ref} id={tipId}>
      {label}
    </div>,
    document.body,
  )
}

// Delegation includes portalled menus and dialogs. Touch has no persistent hover.
export function Tips() {
  const [hint, set] = useState<Hint>()
  useEffect(() => {
    let timer: number, owner: HTMLElement | undefined
    const observer = new MutationObserver(() => {
      if (owner && (!owner.isConnected || !owner.dataset.tip || !owner.getClientRects().length)) hide()
      else if (owner?.dataset.tip && document.getElementById(tipId)?.textContent !== owner.dataset.tip)
        set({ owner, label: owner.dataset.tip })
    })
    function hide() {
      if (!owner) return
      clearTimeout(timer)
      observer.disconnect()
      owner = undefined
      set(undefined)
    }
    function show(e: Event) {
      if (e instanceof PointerEvent && (e.pointerType === 'touch' || e.buttons)) return
      if (!(e.target instanceof Element)) return
      const target = e.target.closest<HTMLElement>('[data-tip]')
      if (!target?.dataset.tip || target === owner) return
      if (e.type === 'focusin' && !e.target.matches(':focus-visible')) return
      hide()
      owner = target
      timer = window.setTimeout(
        () => {
          if (
            !target.isConnected ||
            !target.dataset.tip ||
            (!target.matches(':hover') && !target.matches(':focus-within'))
          )
            return hide()
          set({ owner: target, label: target.dataset.tip })
          observer.observe(document.body, { childList: true, subtree: true })
          observer.observe(target, { attributes: true, attributeFilter: ['data-tip'] })
        },
        e.type === 'focusin' ? 100 : 360,
      )
    }
    function leave(e: Event) {
      const next = (e as MouseEvent).relatedTarget
      if (
        owner &&
        e.target instanceof Node &&
        owner.contains(e.target) &&
        !(next instanceof Node && owner.contains(next))
      )
        hide()
    }
    const events: Record<string, (e: Event) => void> = {
      pointerover: show,
      focusin: show,
      pointerout: leave,
      focusout: leave,
      pointerdown: hide,
      pointercancel: hide,
      keydown: hide,
      scroll: hide,
    }
    for (const [k, v] of Object.entries(events)) document.addEventListener(k, v, true)
    window.addEventListener('resize', hide)
    window.addEventListener('blur', hide)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      for (const [k, v] of Object.entries(events)) document.removeEventListener(k, v, true)
      window.removeEventListener('resize', hide)
      window.removeEventListener('blur', hide)
    }
  }, [])
  return hint ? <Bubble {...hint} /> : null
}
