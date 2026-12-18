import { useState, useRef } from 'react'
import { ArrowRight, ImagePlus, Check, LoaderCircle } from 'lucide-react'
import { features, transfer } from './styles'
import { readPhoto } from './images'
import type { Build, Translate } from './options'
export function Inspiration({
  draft,
  src,
  t,
  apply,
}: {
  draft: Build
  src: string
  t: Translate
  apply: (v: Build) => void
}) {
  const [ref, set] = useState(draft.inspiration?.image)
  const [selected, select] = useState(draft.inspiration?.features ?? [5])
  const [busy, wait] = useState(false)
  const [error, warn] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const value = transfer(draft, ref || '', selected)
  const enough = value.parts.length <= 2
  async function read(f?: File) {
    if (!f || busy) return
    wait(true)
    warn(false)
    try {
      set(await readPhoto(f, 1024))
    } catch {
      warn(true)
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <p>
        {t(
          'Borrow details from a second car. Your vehicle, framing and surroundings stay the reference.',
          'Inspirez-vous d’une deuxième auto. Votre voiture, son cadrage et le décor restent la référence.',
        )}
      </p>
      <div className="inspPair">
        <div>
          <img src={src} alt="" />
          <b>{t('Your car', 'Votre voiture')}</b>
        </div>
        <button
          onClick={() => file.current?.click()}
          disabled={busy}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            void read(e.dataTransfer.files[0])
          }}
        >
          {ref ? <img src={ref} alt="" /> : busy ? <LoaderCircle className="rotor" /> : <ImagePlus />}
          <b>
            {ref
              ? t('Replace inspiration', 'Changer la référence')
              : t('Add inspiration', 'Ajouter une inspiration')}
          </b>
        </button>
      </div>
      <input
        hidden
        ref={file}
        type="file"
        accept="image/*"
        onChange={(e) => {
          void read(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {error && (
        <p role="alert">{t('Choose a photo under 25 MB.', 'Choisissez une photo de moins de 25 Mo.')}</p>
      )}
      <strong>{t('What should carry over?', 'Quels éléments reprendre ?')}</strong>
      <div className="featurePills">
        {features(t).map((label, i) => (
          <button
            key={i}
            aria-pressed={selected.includes(i)}
            onClick={() =>
              select(
                selected.includes(i)
                  ? selected.filter((n) => n !== i)
                  : i === 5
                    ? [5]
                    : [...selected.filter((n) => n !== 5), i],
              )
            }
          >
            {selected.includes(i) && <Check />}
            {label}
          </button>
        ))}
      </div>
      <div className="labFooter">
        <small>
          {!enough
            ? t(
                'Remove a part first. Up to three reference photos.',
                'Retirez une pièce. Trois références maximum.',
              )
            : t(
                'Replaces matching settings. Both photos are sent only when you confirm a render.',
                'Remplace les réglages correspondants. Les deux photos seront envoyées après confirmation du rendu.',
              )}
        </small>
        <button
          className="primary"
          disabled={!ref || busy || !selected.length || !enough}
          onClick={() => apply(value)}
        >
          {t('Apply inspiration', 'Appliquer l’inspiration')}
          <ArrowRight />
        </button>
      </div>
    </>
  )
}
