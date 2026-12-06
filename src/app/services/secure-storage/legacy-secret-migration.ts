/**
 * v3.35.0 persisted secrets in localStorage under `<uuid>-<uuid>` (and `<uuid>-<uuid>_`
 * for the recovery password). The in-memory mock never reads those keys, so an upgrade
 * leaves the plaintext seed on disk. This moves a matching value into the memory map
 * and deletes the localStorage entry. It does not log values.
 */
const LEGACY_PLAINTEXT_SECRET_KEY: RegExp =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-\1_?$/i

export interface LegacyStorage {
  readonly length: number
  key(index: number): string | null
  getItem(key: string): string | null
  removeItem(key: string): void
}

let removedCount = 0

export function legacyPlaintextSecretsWereRemoved(): boolean {
  return removedCount > 0
}

export function setLegacyPlaintextSecretsRemoved(count: number): void {
  if (count > 0) {
    removedCount = count
  }
}

export function migrateLegacyPlaintextSecrets(storage: LegacyStorage, memory: Map<string, string>): number {
  const keys: string[] = []
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index)
    if (key !== null && LEGACY_PLAINTEXT_SECRET_KEY.test(key)) {
      keys.push(key)
    }
  }

  for (const key of keys) {
    const value = storage.getItem(key)
    if (value !== null && !memory.has(key)) {
      memory.set(key, value)
    }
    storage.removeItem(key)
  }

  return keys.length
}
