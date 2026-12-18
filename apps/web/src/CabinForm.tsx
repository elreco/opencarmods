import { ColorField } from './ColorField'
import { Check } from 'lucide-react'
import { cabinColors, cabinNames, cabinControls, cabinParent } from './interior'
import type { Build, Settings, Translate } from './options'
import { Choice } from './Choice'
export function CabinForm({
  t,
  cat,
  values,
  set,
  remove,
  pause,
}: {
  t: Translate
  pause: (editing: boolean) => void
  cat: number
  values: Build['mods']
  set: (i: number, v: Settings) => void
  remove: (i: number) => void
}) {
  const all = cabinControls(t),
    names = cabinNames(t),
    v = values[cat]
  const current = all[cat - 19]
  const change = (patch: Settings) =>
    set(cat, { option: 0, ...(cat === 23 && { hex: '#7853BD', amount: 45 }), ...v, ...patch })
  return (
    <div className="cabinForm">
      <div className="materialGrid">
        {current.options.map((label, i) => (
          <button key={i} aria-pressed={i === v?.option} onClick={() => change({ option: i })}>
            <i
              style={{ backgroundColor: v?.hex || (cat === 23 ? '#7853BD' : '#48494b') }}
              className={
                'fabric pattern' +
                (cat === 23
                  ? 'Light'
                  : cat === 22
                    ? [4, 6, 7, 8, 4, 7][i]
                    : cat === 20 && i === 2
                      ? 4
                      : i)
              }
            />
            {label}
          </button>
        ))}
      </div>
      <div className="row field">
        <b>{t('Color', 'Couleur')}</b>
        <span>{v?.hex ? (names[cabinColors.indexOf(v.hex)] ?? v.hex) : t('From photo', 'Photo')}</span>
      </div>
      <div className="swatches">
        {cabinColors.map((hex, i) => (
          <button
            key={hex}
            aria-label={names[i]}
            data-tip={names[i]}
            aria-pressed={v?.hex === hex}
            onClick={() => change({ hex })}
            style={{ backgroundColor: hex }}
          >
            {v?.hex === hex && <Check />}
          </button>
        ))}
      </div>
      <div className="cabinColor">
        <ColorField
          t={t}
          label={t('Custom color', 'Couleur personnalisée')}
          name={t('Custom color', 'Couleur personnalisée')}
          value={v?.hex}
          fallback="#222427"
          apply={(hex) => change({ hex })}
          pause={pause}
        />
      </div>
      {cat === 23 && (
        <label>
          {t('Intensity', 'Intensité')} · {v?.amount ?? 45}%
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={v?.amount ?? 45}
            onChange={(e) => change({ amount: +e.target.value })}
          />
        </label>
      )}
      {all.map(({ name, options }, i) => {
        const k = i + 19
        if (k === cat || cabinParent(k) !== cat) return null
        const val = values[k]
        return (
          <div className="cabinExtra" key={k}>
            <b>{name}</b>
            <Choice
              aria-label={name}
              value={val?.option ?? ''}
              onValueChange={(n) => (n === '' ? remove(k) : set(k, { ...val, option: +n }))}
            >
              <option value="">{t('From photo', 'Photo')}</option>
              {options.map((opt, j) => (
                <option key={j} value={j}>
                  {opt}
                </option>
              ))}
            </Choice>
            {k === 28 && (
              <ColorField
                t={t}
                label={t('Stitch color', 'Couleur des surpiqûres')}
                value={val?.hex}
                fallback="#F1E6D0"
                apply={(hex) => set(k, { option: val?.option ?? 0, hex })}
                pause={pause}
              />
            )}
          </div>
        )
      })}
      <small>
        {t(
          'Only visible surfaces are requested. For a strict boundary, use Edit area on the photo.',
          'Seules les surfaces visibles sont demandées. Pour une limite précise, utilisez Zone à modifier sur la photo.',
        )}
      </small>
    </div>
  )
}
