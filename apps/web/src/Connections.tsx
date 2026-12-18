import { purpose, priceNote } from './editors'
import { Choice as ChoiceField } from './Choice'
import { useEffect, useState } from 'react'
import { Check, KeyRound, ExternalLink } from 'lucide-react'
import {
  desktop,
  keys,
  saveAccess,
  forgetAccess,
  hasKey,
  claudeRouter,
  models,
  providers,
  authorize,
  catalog,
  type Choice,
  type Provider,
} from './ai'
import { CodexConnect } from './CodexConnect'
import { modelOptions } from './modelOptions'
import type { Translate } from './options'
export function Connections({
  t,
  active,
  manual,
  saving,
  setActive,
  close,
  notify,
  list,
  setList,
}: {
  t: Translate
  manual?: () => void
  active: Provider
  saving: boolean
  setActive: (v: Provider) => void
  close: () => void
  notify: (v: string) => void
  list: Choice[]
  setList: (v: Choice[]) => void
}) {
  const [id, select] = useState<Provider>(active),
    [value, input] = useState(''),
    [model, choose] = useState(models[active]),
    [pending, wait] = useState(false),
    [custom, allow] = useState(false),
    [fetching, setFetching] = useState(false)
  const options = modelOptions(id, list)
  const listed = options.some((option) => option.id === model)
  const unavailable = !listed
  useEffect(() => {
    fetch('/api/providers')
      .then((r) => r.json())
      .then((data) => {
        if (data.custom) {
          models.custom = data.custom
          allow(true)
        }
      })
      .catch(() => {})
  }, [])
  useEffect(() => {
    if (id !== 'openrouter' || list.length) return
    let current = true
    setFetching(true)
    catalog()
      .then((items) => {
        if (current) setList(items)
      })
      .catch(() => {}) // The bundled models remain selectable offline.
      .finally(() => {
        if (current) setFetching(false)
      })
    return () => {
      current = false
    }
  }, [id, list.length, setList])
  function modelNote() {
    if (unavailable)
      return t(
        'Select a supported photo editor. Your saved key is unchanged.',
        'Choisissez un modèle de retouche. Votre clé reste enregistrée.',
      )
    if (id === 'claude')
      return t(
        'Claude refines the instructions. Choose a separate image provider for rendering.',
        'Claude affine la consigne. Choisissez un autre fournisseur pour le rendu.',
      )
    if (id === 'custom') return t('Model configured by the host.', 'Modèle configuré par l’hébergeur.')
    if (id === 'openrouter' && !list.length)
      return fetching
        ? t('Checking model availability…', 'Vérification des modèles…')
        : t(
            'Built-in list · OpenRouter catalog unavailable.',
            'Liste intégrée · Catalogue OpenRouter indisponible.',
          )
    return priceNote(id, model, t)
  }
  function selectProviderCodex() {
    setActive('codex')
    void saveAccess('codex').catch(() => {})
    notify(t('Codex connected', 'Codex connecté'))
    close()
  }
  async function connect(router = false) {
    wait(true)
    try {
      if (router && !keys.openrouter) {
        await authorize(models.openrouter, model)
        return
      }
      if (!router && value.trim()) keys[id] = value.trim()
      if (!router && !keys[id]) throw Error()
      models[id] = model.trim()
      await saveAccess(id, router)
      if (id !== 'claude') setActive(id)
      notify(t('Connection saved on this browser', 'Connexion enregistrée sur ce navigateur'))
      close()
    } catch {
      notify(
        t(
          'Could not save this connection. Check browser storage.',
          'Impossible de sauvegarder cette connexion. Vérifiez le stockage du navigateur.',
        ),
      )
    } finally {
      wait(false)
    }
  }
  return (
    <div className="settings">
      <p>
        {t(
          'Connections are saved in this browser. On a shared device, choose Forget before leaving.',
          'Connexions enregistrées dans ce navigateur. Sur un appareil partagé, utilisez Oublier avant de partir.',
        )}
      </p>
      <div className="providers">
        {(Object.keys(providers) as Provider[])
          .filter((p) => p !== 'custom' || custom)
          .map((p) => (
            <button
              key={p}
              disabled={pending}
              className={p === id ? 'sel' : ''}
              onClick={() => {
                if (p === 'codex' && keys.codex && active !== 'codex') {
                  selectProviderCodex()
                  return
                }
                input('')
                choose(models[p])
                select(p)
              }}
            >
              {p === 'codex' && !desktop ? 'ChatGPT' : providers[p]}
              {hasKey(p) && <Check />}
            </button>
          ))}
      </div>
      {id === 'openrouter' && !desktop && (
        <>
          <button
            className="wide primary"
            disabled={saving || pending || unavailable}
            onClick={() => authorize(model)}
          >
            {t('Continue with OpenRouter', 'Continuer avec OpenRouter')}
            <ExternalLink />
          </button>
          <small>
            {t(
              'Sign in with OpenRouter or enter your own key below.',
              'Connectez-vous avec OpenRouter ou saisissez votre clé ci-dessous.',
            )}
          </small>
        </>
      )}
      {id === 'codex' ? (
        desktop ? (
          <CodexConnect t={t} close={close} finish={selectProviderCodex} />
        ) : (
          <div className="codexPane">
            <b>{t('ChatGPT on the web · Manual transfer', 'ChatGPT sur le web · Transfert manuel')}</b>
            <p>
              {t(
                'Use your ChatGPT account in a separate tab. After choosing changes, copy the brief, attach your photos in ChatGPT and import the result here. No API key required.',
                'Utilisez votre compte ChatGPT dans un autre onglet. Après vos choix, copiez la consigne, joignez les photos dans ChatGPT et importez le résultat ici. Aucune clé API nécessaire.',
              )}
            </p>
            <button className="primary" onClick={manual ?? close}>
              {manual
                ? t('Prepare transfer', 'Préparer le transfert')
                : t('Back to my project', 'Retour au projet')}
            </button>
            <b>{t('Automatic renders on Windows', 'Rendu automatique sur Windows')}</b>
            <p>
              {t(
                'The optional Windows app connects to the ChatGPT account signed into Codex on that PC. Your plan and limits apply.',
                'L’application Windows utilise le compte ChatGPT connecté à Codex sur ce PC, selon votre forfait et vos limites.',
              )}
            </p>
            <a target="_blank" rel="noreferrer" href="https://github.com/elreco/opencarmods#chatgpt">
              {t('Windows setup', 'Installation sous Windows')} ↗
            </a>
          </div>
        )
      ) : (
        <>
          {id === 'openai' && (
            <small>
              {t(
                'OpenAI API key · API usage is billed separately from ChatGPT. For your ChatGPT account, choose the ChatGPT tab.',
                'Clé API OpenAI · Facturation distincte de ChatGPT. Pour utiliser votre compte ChatGPT, choisissez l’onglet ChatGPT.',
              )}
            </small>
          )}
          <div className="modelPicker">
            <label htmlFor="connectionModel">{t('Model', 'Modèle')}</label>
            <small>
              {id === 'claude'
                ? t(
                    'Optional analysis only. Your image model stays selected.',
                    'Analyse facultative. Le modèle d’image reste sélectionné.',
                  )
                : t(
                    'Used for all renders, backgrounds, variants and views.',
                    'Utilisé pour tous les rendus, décors, variantes et vues.',
                  )}
            </small>
            <div className="modelSelect">
              <ChoiceField
                id="connectionModel"
                value={model}
                disabled={pending}
                onValueChange={(choice) => choose(choice)}
                aria-describedby="modelNote"
              >
                {!listed && (
                  <option value={model} disabled={unavailable}>
                    {model}
                  </option>
                )}
                {options.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {purpose(m.id, t) ? ' · ' + purpose(m.id, t) : ''}
                  </option>
                ))}
              </ChoiceField>
            </div>
            <small id="modelNote" role="status">
              {modelNote()}
            </small>
          </div>
          {id === 'claude' && (!desktop || !!keys.openrouter) && (
            <>
              <button
                className="wide routerClaude"
                disabled={pending || saving}
                onClick={() => connect(true)}
                aria-pressed={claudeRouter}
              >
                {keys.openrouter
                  ? t('Use Claude via OpenRouter', 'Utiliser Claude via OpenRouter')
                  : t('Continue with OpenRouter', 'Continuer avec OpenRouter')}
                <ExternalLink />
              </button>
              <small>
                {t(
                  'Uses OpenRouter credits. Or use your own Anthropic API key below.',
                  'Utilise les crédits OpenRouter. Vous pouvez aussi utiliser votre clé API Anthropic.',
                )}
              </small>
              <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">
                {t('Get an Anthropic API key', 'Obtenir une clé API Anthropic')} ↗
              </a>
            </>
          )}
          <label>
            {id === 'claude'
              ? t('Anthropic API key', 'Clé API Anthropic')
              : t('Personal API key', 'Clé API personnelle')}
            <input
              type="password"
              autoComplete="off"
              placeholder={keys[id] ? '••••••••••••' : 'API key'}
              value={value}
              onChange={(e) => input(e.target.value)}
            />
          </label>
          <small>
            {id === 'openrouter'
              ? t(
                  'Direct to OpenRouter. Your credits apply.',
                  'Envoi direct à OpenRouter. Vos crédits sont utilisés.',
                )
              : t(
                  'Each request sends your key and images via our stateless relay to this provider. Provider charges apply.',
                  'Chaque requête transmet votre clé et vos images via notre relais sans stockage. Tarifs du fournisseur applicables.',
                )}
          </small>
          <div className="row gap-2">
            {(keys[id] || hasKey(id)) && (
              <button
                onClick={async () => {
                  try {
                    await forgetAccess(id)
                    close()
                  } catch {
                    notify(
                      t('Could not remove saved connection.', 'Suppression de la connexion impossible.'),
                    )
                  }
                }}
              >
                {t('Forget', 'Oublier')}
              </button>
            )}
            <button
              className="primary grow"
              disabled={pending || unavailable || (!value.trim() && !keys[id]) || !model.trim()}
              onClick={() => connect()}
            >
              <KeyRound />
              {pending
                ? t('Connecting…', 'Connexion…')
                : t('Use this connection', 'Utiliser cette connexion')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
