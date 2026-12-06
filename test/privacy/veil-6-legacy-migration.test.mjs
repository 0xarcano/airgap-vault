import assert from 'node:assert/strict'
import { test } from 'node:test'

const { migrateLegacyPlaintextSecrets } = await import(
  '../../src/app/services/secure-storage/legacy-secret-migration.ts'
)

const SECRET_ID = '99999999-aaaa-4bbb-8ccc-dddddddddddd'
const SECRET_KEY = `${SECRET_ID}-${SECRET_ID}`
const RECOVERY_KEY = `${SECRET_KEY}_`
const SYNTHETIC_SECRET = 'deadbeef00cafebabe'
const SYNTHETIC_RECOVERY = 'cafebabe00deadbeef'

function memoryStorage(initial) {
  const data = new Map(Object.entries(initial))
  return {
    get length() {
      return data.size
    },
    key(index) {
      return Array.from(data.keys())[index] ?? null
    },
    getItem(key) {
      return data.has(key) ? data.get(key) : null
    },
    removeItem(key) {
      data.delete(key)
    },
    data
  }
}

test('VEIL-6 moves a v3.35.0 plaintext secret into memory and deletes the localStorage keys', () => {
  const storage = memoryStorage({
    [SECRET_KEY]: SYNTHETIC_SECRET,
    [RECOVERY_KEY]: SYNTHETIC_RECOVERY,
    theme: 'dark'
  })
  const memory = new Map()

  const removed = migrateLegacyPlaintextSecrets(storage, memory)

  assert.equal(removed, 2)
  assert.equal(memory.get(SECRET_KEY), SYNTHETIC_SECRET)
  assert.equal(memory.get(RECOVERY_KEY), SYNTHETIC_RECOVERY)
  assert.equal(storage.getItem(SECRET_KEY), null)
  assert.equal(storage.getItem(RECOVERY_KEY), null)
  assert.equal(storage.getItem('theme'), 'dark')
})

test('VEIL-6 does not overwrite a secret already held in memory', () => {
  const storage = memoryStorage({ [SECRET_KEY]: 'from-disk' })
  const memory = new Map([[SECRET_KEY, 'already-in-memory']])

  migrateLegacyPlaintextSecrets(storage, memory)

  assert.equal(memory.get(SECRET_KEY), 'already-in-memory')
  assert.equal(storage.getItem(SECRET_KEY), null)
})

test('VEIL-6 ignores keys that are not a duplicated secret id', () => {
  const storage = memoryStorage({
    'not-a-uuid': 'leave-me',
    '99999999-aaaa-4bbb-8ccc-dddddddddddd-other': 'leave-me-too'
  })
  const memory = new Map()

  const removed = migrateLegacyPlaintextSecrets(storage, memory)

  assert.equal(removed, 0)
  assert.equal(memory.size, 0)
  assert.equal(storage.length, 2)
})
