import { cabinControls } from './interior'
import { useState, useRef } from 'react'
import { ArrowRight, ImagePlus, Check, LoaderCircle } from 'lucide-react'
import { features, transfer } from './styles'
import { readPhoto } from './images'
import type { Build, Translate } from './options'
export function Inspiration({
  interior,
  draft,
  src,
  t,
  apply,
}: {
  interior: boolean
  draft: Build
  src: string
  t: Translate
  apply: (v: Build) => void
}) {
  const [ref, set] = useState(draft.inspiration?.image)
  const [selected, select] = useState(draft.inspiration?.features ?? (interior ? [19, 22, 24] : [5]))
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
        {interior
          ? t(
              'Add an interior photo and select the details to borrow.',
              'Ajoutez une photo d’habitacle et choisissez les détails à reprendre.',
            )
          : t(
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
        {(interior
          ? cabinControls(t)
              .slice(0, 10)
              .map((f) => f.name)
          : features(t)
        ).map((label, index) => {
          const i = interior ? 19 + index : index
          return (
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
          )
        })}
      </div>
      <div className="labFooter">
        <small>
          {!enough
            ? t(
                'Remove a part first. Up to three reference photos.',
                'Retirez une pièce. Trois références maximum.',
              )
            : t(
                'Replaces matching settings. With Auto on, applying sends both photos to your connected model and may cost credits.',
                'Remplace les réglages correspondants. En mode Auto, appliquer envoie les deux photos au modèle connecté et peut coûter des crédits.',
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
