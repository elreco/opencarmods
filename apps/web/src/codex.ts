import Dexie from 'dexie'
import { bridge, keys } from './ai'

const db = new Dexie('OpenCarModsDevice')
db.version(1).stores({ devices: 'id' })
const devices = db.table<{ id: string; privateKey: CryptoKey }>('devices')
const encode = (value: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(value)))
async function post(path: string, body: object, signal?: AbortSignal, token?: string) {
  const res = await fetch(bridge + path, {
    method: 'POST',
    redirect: 'error',
    credentials: 'omit',
    headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) },
    body: JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000),
  })
  if (!res.ok) throw Error(String(res.status))
  return res.json()
}
// The one-time code is a fragment. Strip it before rendering the studio.
export function launchCode() {
  const match = location.hash.match(/^#ocm-codex=([0-9a-f]{32})$/)
  if (!match) return
  history.replaceState(null, '', location.pathname + location.search)
  return match[1]
}
export async function pair(code: string, signal?: AbortSignal) {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, [
    'sign',
    'verify',
  ])
  const publicKey = encode(await crypto.subtle.exportKey('spki', pair.publicKey))
  const { token } = await post('/pair', { pin: code.trim(), publicKey }, signal)
  if (!token) throw Error()
  keys.codex = token
  await devices.put({ id: 'codex', privateKey: pair.privateKey }).catch(() => {})
}
export async function reconnect(signal: AbortSignal) {
  const { nonce, paired } = await post('/challenge', {}, signal)
  if (!paired) return 'code'
  const device = await devices.get('codex').catch(() => undefined)
  if (!device || !nonce) return 'restart'
  const signature = encode(
    await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      device.privateKey,
      new TextEncoder().encode(nonce),
    ),
  )
  const { token } = await post('/resume', { signature }, signal)
  if (!token) throw Error()
  keys.codex = token
  return 'connected'
}
export async function forgetCodex() {
  if (localStorage.getItem('imageProvider') === 'codex') localStorage.removeItem('imageProvider')
  const token = keys.codex
  delete keys.codex
  await devices.delete('codex').catch(() => {})
  if (token) await post('/forget', {}, AbortSignal.timeout(2500), token).catch(() => {})
}
