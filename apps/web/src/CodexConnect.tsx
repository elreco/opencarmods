import { useState } from 'react'
import { connectCodex, keys, forgetAccess } from './ai'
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
  const [pending, wait] = useState(false)
  const [failed, fail] = useState(false)
  async function connect() {
    wait(true)
    fail(false)
    try {
      if ((await connectCodex()) || (await connectCodex(true))) finish()
      else fail(true)
    } catch {
      fail(true)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="codexPane">
      <b>
        {keys.codex
          ? t('ChatGPT connected via Codex', 'ChatGPT connecté via Codex')
          : t('Sign in with ChatGPT through Codex', 'Connexion à ChatGPT via Codex')}
      </b>
      <p>
        {t(
          'This uses Codex on this PC without an API key. Codex may save generated images. Your account limits apply.',
          'Le rendu passe par Codex sur ce PC, sans clé API. Codex peut conserver les images générées. Les limites de votre compte s’appliquent.',
        )}
      </p>
      {failed && (
        <p role="alert">
          {t('Check your sign-in or install Codex.', 'Vérifiez votre connexion ou installez Codex.')}{' '}
          <a href="https://chatgpt.com/codex" target="_blank" rel="noreferrer">
            Codex ↗
          </a>
        </p>
      )}
      <div className="row gap-2">
        {keys.codex && (
          <button
            disabled={pending}
            onClick={async () => {
              await forgetAccess('codex')
              close()
            }}
          >
            {t('Forget', 'Oublier')}
          </button>
        )}
        <button className="primary grow" disabled={pending} onClick={connect}>
          {pending
            ? t('Connecting…', 'Connexion…')
            : keys.codex
              ? t('Use ChatGPT', 'Utiliser ChatGPT')
              : t('Continue with ChatGPT', 'Continuer avec ChatGPT')}
        </button>
      </div>
    </div>
  )
}
