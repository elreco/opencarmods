import { useEffect, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import * as Dialog from '@radix-ui/react-dialog'
import { Check, Pipette, Palette } from 'lucide-react'
import { HexColorPicker } from 'react-colorful'
import type { Translate } from './options'
import './colorField.css'

type Props = {
  t: Translate
  label: string
  value?: string
  fallback?: string
  name?: string
  apply: (value: string) => void
  pause: (editing: boolean) => void
}
const valid = (hex: string) => /^#[0-9A-F]{6}$/i.test(hex)
const Eye = (window as Window & { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } })
  .EyeDropper
function PaletteEditor({ t, value, fallback = '#FFFFFF', apply, close }: Props & { close: () => void }) {
  const initial = value ?? fallback
  const [hex, set] = useState(initial)
  const [text, write] = useState(initial)
  const [channels, change] = useState(() =>
    [1, 3, 5].map((i) => String(parseInt(initial.slice(i, i + 2), 16))),
  )
  function update(next: string) {
    const color = next.toUpperCase()
    write(color)
    if (!valid(color)) return
    set(color)
    change([1, 3, 5].map((i) => String(parseInt(color.slice(i, i + 2), 16))))
  }
  const ready = valid(text) && channels.every((v) => v !== '')
  return (
    <form
      className="paletteEditor"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) {
          apply(hex)
          close()
        }
      }}
    >
      <div className="colorSummary">
        <i style={{ background: hex }} />
        <b>{hex}</b>
        {Eye && (
          <button
            type="button"
            className="plain"
            onClick={async () => {
              try {
                update((await new Eye().open()).sRGBHex)
              } catch {
                /* The user can dismiss the browser eyedropper. */
              }
            }}
          >
            <Pipette />
            {t('Pick color', 'Pipette')}
          </button>
        )}
      </div>
      <HexColorPicker color={hex} onChange={update} />
      <div className="colorNumbers">
        <label>
          HEX
          <input
            type="text"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={!valid(text)}
            maxLength={7}
            value={text}
            onFocus={(e) => e.target.select()}
            onChange={(e) => update('#' + e.target.value.trim().replace(/^#/, ''))}
          />
        </label>
        {channels.map((v, i) => (
          <label key={i}>
            {t('RGB', 'RVB')[i]}
            <input
              inputMode="numeric"
              maxLength={3}
              value={v}
              onFocus={(e) => e.target.select()}
              aria-invalid={!v}
              onChange={(e) => {
                const n = e.target.value
                if (!/^\d{0,3}$/.test(n) || +n > 255) return
                const next = channels.slice()
                next[i] = n
                if (next.every(Boolean))
                  update('#' + next.map((x) => Number(x).toString(16).padStart(2, '0')).join(''))
                else change(next)
              }}
            />
          </label>
        ))}
      </div>
      <div className="colorActions">
        <button type="button" onClick={close}>
          {t('Cancel', 'Annuler')}
        </button>
        <button type="submit" className="primary" disabled={!ready}>
          <Check />
          {t('Apply color', 'Appliquer')}
        </button>
      </div>
    </form>
  )
}

export function ColorField(props: Props) {
  const { name, value, label, pause } = props
  const [open, show] = useState(false)
  const [small, mobile] = useState(() => matchMedia('(max-width: 700px)').matches)
  useEffect(() => {
    const mq = matchMedia('(max-width: 700px)')
    const resize = () => {
      mobile(mq.matches)
      show(false)
    }
    mq.addEventListener('change', resize)
    return () => mq.removeEventListener('change', resize)
  }, [])
  useEffect(() => {
    if (open) {
      pause(true)
      return () => pause(false)
    }
  }, [open, pause])
  const trigger = (
    <button
      type="button"
      className={name ? 'colorInput row' : 'extraColor'}
      aria-label={label}
      data-tip={label}
      style={name ? undefined : { backgroundColor: value }}
    >
      {name ? (
        <>
          <i style={{ background: value }} />
          <span>{name}</span>
          <code>{value ?? '#HEX'}</code>
          <Palette />
        </>
      ) : (
        !value && <Palette />
      )}
    </button>
  )
  const editor = <PaletteEditor {...props} close={() => show(false)} />
  if (small)
    return (
      <Dialog.Root open={open} onOpenChange={show}>
        <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="shade" />
          <Dialog.Content className="colorPanel compactPicker" aria-describedby={undefined}>
            <Dialog.Title>{label}</Dialog.Title>
            {editor}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    )
  return (
    <Popover.Root open={open} modal onOpenChange={show}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="colorPanel"
          aria-label={label}
          side="left"
          sideOffset={12}
          collisionPadding={14}
        >
          <h2>{label}</h2>
          {editor}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
