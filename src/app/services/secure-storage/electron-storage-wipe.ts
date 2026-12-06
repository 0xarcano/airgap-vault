/**
 * localStorage.clear() only writes Chromium tombstones. The LevelDB logs under
 * "Local Storage" keep the old bytes until compaction. Electron can delete the
 * storage files from the main process; the renderer asks for that on vault reset.
 */
export const ELECTRON_CLEAR_STORAGE_CHANNEL = 'vault-clear-storage-data'

interface ElectronBridge {
  ipcRenderer?: {
    invoke?: (channel: string) => Promise<unknown>
  }
}

export type ElectronRequire = (moduleId: string) => ElectronBridge

export async function requestElectronStorageWipe(nodeRequire: ElectronRequire | undefined): Promise<boolean> {
  if (typeof nodeRequire !== 'function') {
    return false
  }

  try {
    const electron = nodeRequire('electron')
    if (electron?.ipcRenderer && typeof electron.ipcRenderer.invoke === 'function') {
      await electron.ipcRenderer.invoke(ELECTRON_CLEAR_STORAGE_CHANNEL)
      return true
    }
  } catch {
    // Browser builds and older shells have no IPC. localStorage.clear() already ran.
    return false
  }

  return false
}
