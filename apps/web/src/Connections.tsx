import { useEffect, useState } from 'react'
import { Check, KeyRound, ExternalLink } from 'lucide-react'
import { keys, bridge, models, providers, authorize, catalog, type Choice, type Provider } from './ai'
import type { Translate } from './options'
export function Connections({
  t,
  active,
  saving,
  setActive,
  close,
  notify,
  list,
  setList,
}: {
  t: Translate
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
    [custom, allow] = useState(false)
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
    if (id === 'openrouter' && !list.length)
      catalog()
        .then(setList)
        .catch(() => notify('OpenRouter offline'))
  }, [id])
  async function connect() {
    wait(true)
    try {
      if (value.trim()) {
        if (id === 'codex') {
          const res = await fetch(bridge + '/pair', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pin: value.trim() }),
            signal: AbortSignal.timeout(20000),
          })
          if (!res.ok) throw Error()
          keys.codex = (await res.json()).token
        } else keys[id] = value.trim()
      }
      if (!keys[id]) throw Error()
      models[id] = model.trim()
      if (id !== 'claude') setActive(id)
      notify(t('Configured for this tab', 'Configuré pour cet onglet'))
      close()
    } catch {
      notify(
        t(
          'Check the code, connector and Codex login.',
          'Vérifiez le code, le connecteur et la session Codex.',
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
          'Bring your own AI. Keys stay in memory until you refresh or close this tab.',
          'Utilisez vos propres IA. Les clés restent en mémoire jusqu’au rechargement ou à la fermeture de cet onglet.',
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
                input('')
                choose(models[p])
                select(p)
              }}
            >
              {providers[p]}
              {keys[p] && <Check />}
            </button>
          ))}
      </div>
      {id === 'openrouter' && (
        <>
          <button className="wide primary" disabled={saving || pending} onClick={authorize}>
            {t('Continue with OpenRouter', 'Continuer avec OpenRouter')}
            <ExternalLink />
          </button>
          <small>
            {t(
              'Connecting redirects this tab and clears other session keys. Or paste your own key below.',
              'La redirection efface les autres clés de session. Vous pouvez aussi coller votre clé ci-dessous.',
            )}
          </small>
        </>
      )}
      {id === 'codex' ? (
        <>
          <p>
            {t(
              'On this computer install Codex, run codex login, then start the companion in the repository. Allow local network access in your browser.',
              'Sur cet ordinateur, installez Codex, lancez codex login puis le connecteur depuis le dépôt. Autorisez le réseau local dans le navigateur.',
            )}
          </p>
          <code>npm ci &amp;&amp; npm run connector</code>
          <a href="https://github.com/elreco/opencarmods#chatgpt" target="_blank" rel="noreferrer">
            {t('Setup instructions', 'Guide de connexion')} ↗
          </a>
        </>
      ) : (
        <>
          <label>
            {t('Model', 'Modèle')}
            {id === 'openrouter' && list.length ? (
              <select value={model} onChange={(e) => choose(e.target.value)}>
                {!list.find((c) => c.id === model) && <option>{model}</option>}
                {list.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            ) : (
              <input value={model} onChange={(e) => choose(e.target.value)} />
            )}
          </label>
          {id === 'claude' && (
            <p>
              {t(
                'Claude reviews your photo and refines the instructions. Choose a separate image provider for rendering.',
                'Claude analyse la photo et affine la consigne. Choisissez un fournisseur d’images séparé pour le rendu.',
              )}
            </p>
          )}
        </>
      )}
      <label>
        {id === 'codex'
          ? t('Pairing code', 'Code de jumelage')
          : t('Personal API key', 'Clé API personnelle')}
        <input
          type="password"
          autoComplete="off"
          placeholder={keys[id] ? '••••••••••••' : id === 'codex' ? '…' : 'API key'}
          value={value}
          onChange={(e) => input(e.target.value)}
        />
      </label>
      <small>
        {id === 'codex'
          ? t(
              'Requires eligible ChatGPT access. Results may also be saved by Codex.',
              'Accès ChatGPT compatible requis. Codex peut aussi conserver les rendus.',
            )
          : id === 'openrouter'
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
        {keys[id] && (
          <button
            onClick={() => {
              delete keys[id]
              close()
            }}
          >
            {t('Forget', 'Oublier')}
          </button>
        )}
        <button
          className="primary grow"
          disabled={pending || (!value.trim() && !keys[id]) || !model.trim()}
          onClick={connect}
        >
          <KeyRound />
          {pending
            ? t('Connecting…', 'Connexion…')
            : t('Use this connection', 'Utiliser cette connexion')}
        </button>
      </div>
    </div>
  )
}
