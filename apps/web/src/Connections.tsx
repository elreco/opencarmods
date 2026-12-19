import './connections.css'
import { ProviderMark } from './ProviderMark'
import { purpose, priceNote } from './editors'
import { Choice as ChoiceField } from './Choice'
import { useEffect, useState } from 'react'
import { Check, KeyRound, ExternalLink, Server, LockKeyhole } from 'lucide-react'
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
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 700px)').matches)
  useEffect(() => {
    const mq = matchMedia('(max-width: 700px)')
    const update = () => setCompact(mq.matches)
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  const keyUrl = {
    openrouter: 'https://openrouter.ai/settings/keys',
    openai: 'https://platform.openai.com/api-keys',
    gemini: 'https://aistudio.google.com/apikey',
    claude: 'https://platform.claude.com/settings/keys',
    custom: '',
    codex: '',
  }[id]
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
      <div
        className="providers"
        role="tablist"
        aria-label={t('Providers', 'Fournisseurs')}
        aria-orientation={compact ? 'horizontal' : 'vertical'}
        onKeyDown={(e) => {
          const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]'))
          const i = tabs.indexOf(e.target as HTMLButtonElement)
          if (i < 0 || pending) return
          const index =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? tabs.length - 1
                : e.key === (compact ? 'ArrowRight' : 'ArrowDown')
                  ? (i + 1) % tabs.length
                  : e.key === (compact ? 'ArrowLeft' : 'ArrowUp')
                    ? (i + tabs.length - 1) % tabs.length
                    : -1
          if (index < 0) return
          e.preventDefault()
          tabs[index].focus()
        }}
      >
        {(Object.keys(providers) as Provider[])
          .filter((p) => p !== 'custom' || custom)
          .map((p) => {
            const name = p === 'codex' && !desktop ? 'ChatGPT' : providers[p]
            const used = active === p && hasKey(p)
            const status = used
              ? t('In use', 'En service')
              : hasKey(p)
                ? t('Saved', 'Enregistré')
                : p === 'claude'
                  ? t('Analysis only', 'Analyse seule')
                  : p === 'codex' && !desktop
                    ? t('Manual transfer', 'Transfert manuel')
                    : p === 'codex'
                      ? t('Local sign-in', 'Connexion locale')
                      : p === 'openrouter' && !desktop
                        ? t('Sign in or API key', 'Compte ou clé API')
                        : t('API key', 'Clé API')
            return (
              <button
                role="tab"
                aria-selected={p === id}
                aria-controls="provider-options"
                id={'provider-' + p}
                tabIndex={p === id ? 0 : -1}
                key={p}
                disabled={pending}
                className={p === id ? 'sel' : ''}
                onClick={(event) => {
                  if (compact)
                    event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
                  if (p === id) return
                  input('')
                  choose(models[p])
                  select(p)
                }}
              >
                {p === 'custom' ? <Server /> : <ProviderMark id={p} />}
                <span>
                  <span>
                    {compact && p === 'gemini' ? 'Gemini' : compact && p === 'codex' ? 'ChatGPT' : name}
                  </span>
                  <small>{status}</small>
                </span>
                {used && <Check className="activeProvider" />}
              </button>
            )
          })}
      </div>
      <section
        role="tabpanel"
        className="providerPanel"
        key={id}
        id="provider-options"
        aria-labelledby={'provider-' + id}
        tabIndex={0}
      >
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
              <a
                target="_blank"
                rel="noreferrer"
                href="https://github.com/elreco/opencarmods/releases/latest"
              >
                {t('Windows setup', 'Installation sous Windows')} ↗
              </a>
            </div>
          )
        ) : (
          <>
            {id === 'openrouter' && !desktop && !keys.openrouter && (
              <>
                <b>{t('No API key to copy', 'Aucune clé à copier')}</b>
                <small>
                  {t(
                    'Sign in and return to the studio. Renders use your OpenRouter credits.',
                    'Connectez-vous puis revenez au studio. Les rendus utilisent vos crédits OpenRouter.',
                  )}
                </small>
                <button
                  className="wide primary"
                  disabled={saving || pending || unavailable}
                  onClick={async () => {
                    wait(true)
                    try {
                      await authorize(model)
                    } catch {
                      wait(false)
                      notify(
                        t(
                          'Sign-in unavailable. Use an API key below.',
                          'Connexion indisponible. Utilisez une clé ci-dessous.',
                        ),
                      )
                    }
                  }}
                >
                  {t('Continue with OpenRouter', 'Continuer avec OpenRouter')}
                  <ExternalLink />
                </button>
              </>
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
                  format={(key, label) => (
                    <span className="modelOption">
                      <ProviderMark id={id} model={key} />
                      <span>{label}</span>
                      {purpose(key, t) && <em>{purpose(key, t)}</em>}
                    </span>
                  )}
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
              </>
            )}
            <div className="keyEntry">
              {keyUrl && (
                <a href={keyUrl} target="_blank" rel="noreferrer">
                  {t('Get a key', 'Créer une clé')} ↗
                </a>
              )}
              <label className="keyField">
                {id === 'claude'
                  ? t('Anthropic API key', 'Clé API Anthropic')
                  : id === 'openrouter' && !desktop && !keys.openrouter
                    ? t('Or paste a key', 'Ou collez une clé')
                    : t('Personal API key', 'Clé API personnelle')}
                <input
                  type="password"
                  autoComplete="off"
                  placeholder={keys[id] ? '••••••••••••' : 'API key'}
                  spellCheck={false}
                  autoCapitalize="none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && value.trim() && !pending && !unavailable && model.trim())
                      void connect()
                  }}
                  value={value}
                  onChange={(e) => input(e.target.value)}
                />
              </label>
            </div>
            {id === 'openai' && (
              <small className="keyNote">
                {t(
                  'API usage is billed separately from ChatGPT. For your account, choose the ChatGPT tab.',
                  'L’API est facturée séparément de ChatGPT. Pour votre compte, ouvrez l’onglet ChatGPT.',
                )}
              </small>
            )}
            <small className="relayNote">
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
            {(id !== 'openrouter' || desktop || keys.openrouter || value.trim()) && (
              <div className="row gap-2 authActions">
                {(keys[id] || hasKey(id)) && (
                  <button
                    onClick={async () => {
                      try {
                        await forgetAccess(id)
                        close()
                      } catch {
                        notify(
                          t(
                            'Could not remove saved connection.',
                            'Suppression de la connexion impossible.',
                          ),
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
            )}
          </>
        )}
      </section>
      <div className="connectionFoot">
        <LockKeyhole />
        <small>
          {t(
            'Saved in this browser. On a shared device, choose Forget before leaving.',
            'Connexions enregistrées dans ce navigateur. Sur un appareil partagé, utilisez Oublier avant de partir.',
          )}
        </small>
      </div>
    </div>
  )
}
