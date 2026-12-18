import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Monitor, LoaderCircle, Download, RefreshCw, KeyRound, Check } from 'lucide-react'
import { keys } from './ai'
import { pair, reconnect, forgetCodex } from './codex'
import type { Translate } from './options'

export function CodexConnect({
  t,
  finish,
  close,
}: {
  t: Translate
  finish: () => void
  close: () => void
}) {
  const touch =
    /Android|iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const [state, set] = useState(keys.codex ? 'connected' : touch ? 'phone' : 'waiting')
  const [pin, input] = useState('')
  const ctrl = useRef<AbortController | null>(null)
  async function connect(code?: string) {
    ctrl.current?.abort()
    const abort = new AbortController()
    ctrl.current = abort
    set('waiting')
    try {
      const status = code
        ? await pair(code, abort.signal).then(() => 'connected')
        : await reconnect(abort.signal)
      if (abort.signal.aborted) return
      if (status === 'connected') finish()
      else set(status)
    } catch (error) {
      if (!abort.signal.aborted)
        set(
          (error as Error).message === '503'
            ? 'login'
            : (error as Error).message === '403'
              ? 'invalid'
              : 'offline',
        )
    }
  }
  useEffect(() => {
    if (!keys.codex && !touch) void connect()
    return () => ctrl.current?.abort()
  }, [])
  const idle = state !== 'waiting'
  const connected = state === 'connected'
  const note: Record<string, string> = {
    connected: t('Connected on this computer', 'Connecté sur cet ordinateur'),
    phone: t(
      'Codex runs on your computer. On this phone, choose OpenRouter or an image API key.',
      'Codex fonctionne sur votre ordinateur. Sur ce téléphone, utilisez OpenRouter ou une clé API d’image.',
    ),
    waiting: t('Connecting to Codex on this computer…', 'Connexion à Codex sur cet ordinateur…'),
    offline: t(
      'Start the connector or allow local network access in this browser.',
      'Lancez le connecteur ou autorisez le réseau local dans ce navigateur.',
    ),
    login: t(
      'Sign in to ChatGPT in Codex and relaunch the connector.',
      'Connectez-vous à ChatGPT dans Codex, puis relancez le connecteur.',
    ),
    invalid: t(
      'Invalid or expired code. Restart the connector.',
      'Code invalide ou expiré. Relancez le connecteur.',
    ),
    code: t(
      'Connector detected. Use the code shown in its window.',
      'Connecteur détecté. Utilisez le code affiché dans sa fenêtre.',
    ),
    restart: t(
      'Restart the connector to authorize this browser.',
      'Relancez le connecteur pour autoriser ce navigateur.',
    ),
  }
  return (
    <div className="codexPane">
      <div className="localStatus" role="status">
        {!idle ? <LoaderCircle className="rotor" /> : connected ? <Check /> : <Monitor />}
        {note[state]}
      </div>
      {idle && !touch && !connected && (
        <>
          {state !== 'code' && (
            <>
              <a className="getConnector" href="/OpenCarMods-Connector.zip" download>
                <Download />
                {t('Download connector', 'Télécharger le connecteur')}
              </a>
              <small>
                {t(
                  'Extract the ZIP. With Codex signed in and Node.js 22.16+ installed, open OpenCarMods.cmd on Windows or run sh OpenCarMods.command on Mac or Linux. The studio opens connected.',
                  'Décompressez le ZIP. Avec Codex connecté et Node.js 22.16+ installé, ouvrez OpenCarMods.cmd sur Windows ou lancez sh OpenCarMods.command sur Mac ou Linux. Le studio s’ouvre connecté.',
                )}
              </small>
              <button onClick={() => connect()}>
                <RefreshCw />
                {t('Reconnect Codex', 'Reconnecter Codex')}
              </button>
            </>
          )}
          <details open={state === 'code' || state === 'invalid'}>
            <summary>{t('Use a pairing code', 'Utiliser un code de jumelage')}</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void connect(pin)
              }}
            >
              <input
                aria-label={t('Pairing code', 'Code de jumelage')}
                autoComplete="off"
                type="password"
                value={pin}
                onChange={(e) => input(e.target.value)}
              />
              <button disabled={!pin.trim()}>
                <KeyRound />
                {t('Pair', 'Jumeler')}
              </button>
            </form>
          </details>
          <a target="_blank" rel="noreferrer" href="https://github.com/elreco/opencarmods#chatgpt">
            {t('Setup & troubleshooting', 'Installation et dépannage')} ↗
          </a>
        </>
      )}
      {!touch && (
        <small>
          {t(
            'Keep the connector open. Images may be saved by Codex. Closing the connector ends access.',
            'Laissez le connecteur ouvert. Codex peut conserver les images. Fermer le connecteur met fin à l’accès.',
          )}
        </small>
      )}
      {connected && (
        <div className="row gap-2">
          <button
            onClick={() => {
              void forgetCodex()
              close()
            }}
          >
            {t('Forget', 'Oublier')}
          </button>
          <button className="primary grow" onClick={finish}>
            {t('Use Codex', 'Utiliser Codex')}
            <ArrowRight />
          </button>
        </div>
      )}
    </div>
  )
}
