import { recommend, builtins } from './styles'
import { ProviderMark } from './ProviderMark'
import { Choice } from './Choice'
import { useState, useRef, useEffect } from 'react'
import { ScanLine, LoaderCircle, Check, Plug } from 'lucide-react'
import { vehicleSchema } from '../../../packages/core/parts.mjs'
import { visionModels } from '../../../packages/core/identify.mjs'
import type { Translate } from './options'
import type { Vehicle } from './storage'
import { hasKey, claudeRouter, claudeModelID, models, providers, type Provider } from './ai'
import { blankVehicle, recognize, type Vision } from './catalog'

export function CarProfile({
  vehicle,
  src,
  provider,
  save,
  t,
  connect,
}: {
  vehicle?: Vehicle
  src: string
  provider: Provider
  save: (car?: Vehicle, analyzed?: boolean) => void
  t: Translate
  connect: () => void
}) {
  const [car, setCar] = useState(vehicle ?? blankVehicle)
  const [suggested, suggest] = useState(false)
  const [error, setError] = useState('')
  const [busy, wait] = useState(false)
  const available = (Object.keys(visionModels) as Vision[]).filter(hasKey)
  const [preferred, select] = useState<Vision>()
  const [vision, setVision] = useState<string>()
  const id =
    preferred && available.includes(preferred)
      ? preferred
      : (available.find((p) => p === provider) ?? available[0])
  const model = id === 'openai' ? (vision ?? visionModels.openai) : undefined
  const options = available.flatMap<{ value: string; provider: Vision; label: string }>((p) => {
    if (p === 'openai')
      return [
        { value: 'gpt-6.2-sol', provider: p, label: 'OpenAI · GPT-6.2 Sol' },
        { value: 'gpt-6.3-astra', provider: p, label: 'OpenAI · GPT-6.3 Astra' },
      ]
    const via = p === 'claude' && claudeRouter
    return [
      {
        value: p,
        provider: p,
        label: via
          ? 'OpenRouter · ' + claudeModelID(models.claude)
          : providers[p] +
            ' · ' +
            (p === 'claude' ? models.claude : p === 'openrouter' ? 'Gemini 3.8 Flash' : '3.8 Flash'),
      },
    ]
  })
  const control = useRef<AbortController | null>(null)
  useEffect(() => () => control.current?.abort(), [])
  async function detect() {
    if (control.current) return
    const ctrl = new AbortController()
    control.current = ctrl
    setError('')
    wait(true)
    try {
      const data = await recognize(
        id,
        src,
        AbortSignal.any([ctrl.signal, AbortSignal.timeout(65000)]),
        model,
      )
      if (!ctrl.signal.aborted) {
        setCar(data)
        suggest(true)
      }
    } catch {
      if (!ctrl.signal.aborted)
        setError(
          t(
            'Could not identify the car. Check your model access or enter the details below.',
            'Identification impossible. Vérifiez vos accès ou saisissez les informations ci-dessous.',
          ),
        )
    } finally {
      wait(false)
      control.current = null
    }
  }
  const labels: Record<Exclude<keyof Vehicle, 'protectedAreas'>, string> = {
    make: t('Make', 'Marque'),
    model: t('Model', 'Modèle'),
    generation: t('Generation / facelift', 'Génération / phase'),
    trim: t('Trim', 'Finition'),
    year: t('Year', 'Année'),
    color: t('Current color', 'Teinte actuelle'),
    existing: t('Visible modifications', 'Modifications visibles'),
  }
  const examples = {
    make: 'Volkswagen',
    model: 'Golf',
    generation: 'Mk8 Facelift',
    trim: 'GTI',
    year: '2024',
    color: t('Metallic grey', 'Gris métallisé'),
    existing: t('Lowered, aftermarket wheels', 'Abaissée, jantes modifiées'),
  }
  const valid = vehicleSchema.safeParse(car).success && !!car.make.trim() && !!car.model.trim()
  return (
    <div className="carProfile">
      <div className="carIntro">
        {suggested && !!car.protectedAreas?.length ? (
          <div className="identityMap">
            <img src={src} alt="" />
            {car.protectedAreas.map((b, i) => (
              <button
                key={i}
                data-tip={t('Remove protected area', 'Retirer la zone protégée')}
                aria-label={t('Remove protected area ', 'Retirer la zone protégée ') + (i + 1)}
                style={{
                  left: b.x * 100 + '%',
                  top: b.y * 100 + '%',
                  width: b.w * 100 + '%',
                  height: b.h * 100 + '%',
                }}
                onClick={() =>
                  setCar({ ...car, protectedAreas: car.protectedAreas?.filter((_, j) => j !== i) })
                }
              />
            ))}
          </div>
        ) : (
          <img src={src} alt="" />
        )}
        <div>
          <b>{t('Vehicle identification', 'Identification du véhicule')}</b>
          {id ? (
            <>
              <Choice
                aria-label={t('Vision provider', 'Fournisseur d’analyse')}
                disabled={busy}
                value={model ?? id}
                onValueChange={(key) => {
                  const picked = options.find((v) => v.value === key)
                  if (picked) {
                    select(picked.provider)
                    setVision(picked.provider === 'openai' ? key : undefined)
                  }
                }}
                format={(key, label) => (
                  <span className="modelOption visionOption">
                    <ProviderMark id={options.find((v) => v.value === key)!.provider} />
                    <span>{label}</span>
                    {key === 'gpt-6.2-sol' && <em>{t('Standard', 'Standard')}</em>}
                    {key === 'gpt-6.3-astra' && <em>{t('Higher cost', 'Plus cher')}</em>}
                  </span>
                )}
              >
                {options.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Choice>
              <small>
                {t(
                  'One full photo, no web search. Credits may apply. Check the year and trim.',
                  'Photo entière, sans recherche web. Crédits possibles. Vérifiez l’année et la finition.',
                )}
              </small>
              {busy ? (
                <button onClick={() => control.current?.abort()}>
                  <LoaderCircle className="rotor" />
                  {t('Analyzing · Cancel', 'Analyse · Annuler')}
                </button>
              ) : (
                <button onClick={detect}>
                  <ScanLine />
                  {t('Send & identify', 'Envoyer et identifier')}
                </button>
              )}
            </>
          ) : (
            <>
              <small>
                {t(
                  'Enter details manually or connect OpenAI, Google, OpenRouter or Claude for a suggestion.',
                  'Saisissez les informations ou connectez OpenAI, Google, OpenRouter ou Claude pour une suggestion.',
                )}
              </small>
              <button onClick={connect}>
                <Plug />
                {t('Connect AI', 'Connecter une IA')}
              </button>
            </>
          )}
        </div>
      </div>
      {valid && (
        <p className="advice">
          {recommend(car, t).reason} ·{' '}
          {recommend(car, t)
            .indices.map((i) => builtins[i].name)
            .join(' / ')}
          {(car.protectedAreas?.length ?? 0) > 0 &&
            t(' · Badge and plate protection estimated', ' · Protection estimée des logos et plaques')}
        </p>
      )}
      {error && <small role="alert">{error}</small>}
      {suggested && (
        <p className="advice">
          {t(
            'Review year and trim. Tap a green box to remove an incorrect protection.',
            'Vérifiez l’année et la finition. Touchez un cadre vert pour retirer une protection erronée.',
          )}
        </p>
      )}
      <div className="fields">
        {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
          <label key={k}>
            {labels[k]}
            <input
              disabled={busy}
              placeholder={examples[k]}
              value={car[k] ?? ''}
              maxLength={k === 'existing' ? 240 : k === 'color' ? 64 : k === 'year' ? 4 : 48}
              inputMode={k === 'year' ? 'numeric' : 'text'}
              onChange={(e) => setCar({ ...car, [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <small>
        {t(
          'Make and model are required. Leave unknown fields blank. Your profile guides style suggestions and catalog matching.',
          'Marque et modèle obligatoires. Laissez les autres champs vides en cas de doute. Le profil guide les suggestions de styles et le catalogue.',
        )}
      </small>
      <div className="row gap-2">
        {vehicle && (
          <button disabled={busy} onClick={() => save()}>
            {t('Remove profile', 'Retirer le profil')}
          </button>
        )}
        <button
          className="primary grow"
          disabled={busy || !valid}
          onClick={() => save(vehicleSchema.parse(car), suggested)}
        >
          <Check />
          {t('Confirm vehicle', 'Confirmer le véhicule')}
        </button>
      </div>
    </div>
  )
}
