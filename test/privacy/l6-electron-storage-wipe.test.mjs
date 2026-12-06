import assert from 'node:assert/strict'
import { test } from 'node:test'

const { ELECTRON_CLEAR_STORAGE_CHANNEL, requestElectronStorageWipe } = await import(
  '../../src/app/services/secure-storage/electron-storage-wipe.ts'
)

test('L-6 asks Electron to delete local storage files instead of only writing tombstones', async () => {
  const calls = []
  const invoked = await requestElectronStorageWipe((moduleId) => {
    calls.push(moduleId)
    return {
      ipcRenderer: {
        invoke: async (channel) => {
          calls.push(channel)
        }
      }
    }
  })

  assert.equal(invoked, true)
  assert.deepEqual(calls, ['electron', ELECTRON_CLEAR_STORAGE_CHANNEL])
})

test('L-6 does nothing when the page is not running inside Electron', async () => {
  assert.equal(await requestElectronStorageWipe(undefined), false)
})
