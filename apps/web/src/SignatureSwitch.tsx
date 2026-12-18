import { useState } from 'react'
import { signedExports } from './branding'
import type { Translate } from './options'
export function useSignature() {
  const [signed, set] = useState(signedExports)
  const toggle = (enabled: boolean) => {
    set(enabled)
    localStorage.setItem('exportSignature', enabled ? 'on' : 'off')
  }
  return { signed, toggle }
}
export function SignatureSwitch({
  t,
  signed,
  toggle,
}: { t: Translate } & ReturnType<typeof useSignature>) {
  return (
    <label className="exportSplit signatureSwitch">
      <span>
        <img src="/mark.svg" alt="" width="24" />
        {t('OpenCarMods signature', 'Signature OpenCarMods')}
      </span>
      <input type="checkbox" role="switch" checked={signed} onChange={(e) => toggle(e.target.checked)} />
    </label>
  )
}
