import { Injectable } from '@angular/core'

import { ErrorCategory, handleErrorLocal } from './../error-handler/error-handler.service'
import { ElectronRequire, requestElectronStorageWipe } from './electron-storage-wipe'
import { migrateLegacyPlaintextSecrets, setLegacyPlaintextSecretsRemoved } from './legacy-secret-migration'
import { SecureStorage } from './secure-storage.service'

/**
 * Used on every non-native platform (browser and the Electron build, where Ionic reports
 * is('hybrid') === false). Secrets are kept in memory only: they must never be written to
 * localStorage/IndexedDB, which Electron and browsers persist in plaintext on disk, and they
 * must never be logged. This matches the Electron disclaimer that secrets are not persisted.
 */
const inMemorySecrets: Map<string, string> = new Map()

@Injectable({
  providedIn: 'root'
})
export class SecureStorageServiceMock {
  public isSecure = 1

  constructor() {
    console.log('SecureStorageServiceMock constructor')
    if (typeof localStorage !== 'undefined') {
      const removed = migrateLegacyPlaintextSecrets(localStorage, inMemorySecrets)
      setLegacyPlaintextSecretsRemoved(removed)
    }
  }

  public isDeviceSecure(): Promise<any> {
    return new Promise<any>((resolve) => {
      console.warn('SecureStorageServiceMock - This Device is NOT secured')
      resolve({ value: this.isSecure })
    })
  }

  public secureDevice(): Promise<void> {
    return new Promise<void>((resolve) => {
      console.warn('SecureStorageServiceMock - This Device is NOT secured')
      resolve()
    })
  }

  public get(alias: string, _isParanoia: boolean): Promise<SecureStorage> {
    console.log('SecureStorageServiceMock - creating new storage', alias)
    const secureStorage: SecureStorage = {
      init() {
        console.warn('SecureStorageServiceMock - init')

        return new Promise<void>((resolve) => {
          resolve()
        })
      },
      setItem(key: string, value: string): Promise<void> {
        inMemorySecrets.set(alias + '-' + key, value)

        return new Promise<void>((resolve) => {
          resolve()
        })
      },
      getItem(key: string): Promise<any> {
        const result = inMemorySecrets.get(alias + '-' + key) ?? null

        return new Promise<any>((resolve) => {
          resolve({ value: result })
        })
      },
      setupRecoveryPassword(key: string, value: string): Promise<any> {
        const recoverString = '' // TODO: mock it
        inMemorySecrets.set(alias + '-' + key + '_' + recoverString, value)

        return new Promise<any>((resolve) => {
          resolve(recoverString)
        })
      },
      removeItem(key) {
        inMemorySecrets.delete(alias + '-' + key)
        inMemorySecrets.delete(alias + '-' + key + '_')

        return new Promise<any>((resolve) => {
          resolve({})
        })
      }
    }

    return new Promise<SecureStorage>((resolve) => {
      secureStorage
        .init()
        .then(() => {
          resolve(secureStorage)
        })
        .catch(handleErrorLocal(ErrorCategory.SECURE_STORAGE))
    })
  }

  public async wipe(): Promise<void> {
    inMemorySecrets.clear()
    if (typeof localStorage !== 'undefined') {
      localStorage.clear()
    }
    const nodeRequire = (globalThis as { require?: ElectronRequire }).require
    await requestElectronStorageWipe(nodeRequire)
  }
}
