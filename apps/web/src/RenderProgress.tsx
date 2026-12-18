import { ProviderMark } from './ProviderMark'
import { providers, type Provider } from './ai'
import { useState, useEffect } from 'react'
import { Aperture } from 'lucide-react'
import type { Translate } from './options'

export function RenderProgress({
  t,
  src,
  provider,
  assistant,
  cancel,
}: {
  t: Translate
  src: string
  provider: Provider
  assistant: boolean
  cancel: () => void
}) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const start = Date.now()
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <div className="waiting" aria-busy="true">
      <div className="renderPhoto">
        <img src={src} alt="" />
        <div className="scan" />
      </div>
      <div className="row renderState">
        <Aperture />
        <b role="status">
          {assistant
            ? t('Analyzing photo…', 'Analyse de la photo…')
            : t('Rendering…', 'Génération du rendu…')}
        </b>
        <time>
          {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
        </time>
      </div>
      <div className="activity" />
      <p>
        <ProviderMark id={provider} />
        {providers[provider]} ·{' '}
        {t(
          'Cancelling may not stop provider billing.',
          'Une annulation peut rester facturée par le fournisseur.',
        )}
      </p>
      <button onClick={cancel}>{t('Cancel', 'Annuler')}</button>
    </div>
  )
}
