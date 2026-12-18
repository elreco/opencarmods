import Dexie from 'dexie'

// Credentials live in their own database. They are never part of a garage record
// or a project download. The browser profile remains the trust boundary.
const storage = new Dexie('OpenCarModsAccess')
storage.version(1).stores({ connections: 'id' })
const records = storage.table<{ id: string; key: CryptoKey; iv: Uint8Array; cipher: ArrayBuffer }>(
  'connections',
)
export async function remember(id: string, token: string, model: string) {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const additionalData = new TextEncoder().encode(id)
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData },
    key,
    new TextEncoder().encode(JSON.stringify({ token, model })),
  )
  await records.put({ id, key, iv, cipher })
}
export async function savedConnection(id: string) {
  const record = await records.get(id)
  if (!record) return
  const clear = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(record.iv), additionalData: new TextEncoder().encode(id) },
    record.key,
    record.cipher,
  )
  const data = JSON.parse(new TextDecoder().decode(clear))
  if (typeof data.token === 'string' && data.token && typeof data.model === 'string')
    return data as { token: string; model: string }
}
export const eraseConnection = (id: string) => records.delete(id)
