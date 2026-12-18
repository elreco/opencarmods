import { CarFront, Armchair } from 'lucide-react'
import type { Translate } from './options'
export function PhotoType({
  t,
  interior,
  change,
}: {
  t: Translate
  interior: boolean
  change: (v: boolean) => void
}) {
  return (
    <div className="photoType" role="group" aria-label={t('Photo type', 'Type de photo')}>
      <button type="button" aria-pressed={!interior} onClick={() => change(false)}>
        <CarFront />
        {t('Exterior', 'Extérieur')}
      </button>
      <button type="button" aria-pressed={interior} onClick={() => change(true)}>
        <Armchair />
        {t('Interior', 'Habitacle')}
      </button>
    </div>
  )
}
