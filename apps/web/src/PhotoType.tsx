import { Car } from 'lucide-react'
import type { Translate } from './options'

export function CarSeat() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="2" width="5" height="4" rx="1.5" transform="rotate(-16 5.5 4)" />
      <path d="M6 8a2 2 0 0 1 3 1l2.2 6 7.1-1.6a2.3 2.3 0 0 1 2.7 2.2V17l-10 2a3 3 0 0 1-3.5-2L5 10.5A2 2 0 0 1 6 8Z M11 19v3h7" />
    </svg>
  )
}
export function PhotoType({
  t,
  interior,
  change,
  disabled = false,
  navigation = false,
}: {
  t: Translate
  interior: boolean
  change: (v: boolean) => void
  disabled?: boolean
  navigation?: boolean
}) {
  return (
    <div
      className="photoType"
      role="group"
      aria-label={navigation ? t('Switch views', 'Changer de vue') : t('Photo type', 'Type de photo')}
    >
      {[false, true].map((inside) => {
        const label = inside ? t('Interior', 'Intérieur') : t('Exterior', 'Extérieur')
        return (
          <button
            key={label}
            type="button"
            aria-label={label}
            aria-pressed={interior === inside}
            disabled={disabled}
            onClick={() => {
              if (inside !== interior) change(inside)
            }}
          >
            {inside ? <CarSeat /> : <Car />}
            <span>{label}</span>
          </button>
        )
      })}
    </div>
  )
}
