import { contextBridge, ipcRenderer } from 'electron'
import type { Api } from '@/shared/api'

const subscribe =
  <T>(channel: string) =>
  (handler: (value: T) => void) => {
    const listener = (_event: unknown, value: T) => handler(value)
    ipcRenderer.on(channel, listener)
    return () => {
      ipcRenderer.removeListener(channel, listener)
    }
  }

const api: Api = {
  onCommand: subscribe('command'),
  onOpenRequest: subscribe('open-request'),
  takeOpenRequest: () => ipcRenderer.invoke('take-open-request'),
  open: (path) => ipcRenderer.invoke('open', path),
  save: (board) => ipcRenderer.invoke('save', board),
  saveAs: (board) => ipcRenderer.invoke('save-as', board),
  isDraft: () => ipcRenderer.invoke('is-draft'),
  startNew: () => ipcRenderer.invoke('start-new'),
  goHome: () => ipcRenderer.invoke('go-home'),
  listRecents: () => ipcRenderer.invoke('list-recents'),
  forgetRecent: (path) => ipcRenderer.invoke('forget-recent', path),
  showInFinder: (path) => ipcRenderer.invoke('show-in-finder', path),
  moveToTrash: (path) => ipcRenderer.invoke('move-to-trash', path),
  setDirty: (dirty) => ipcRenderer.invoke('set-dirty', dirty),
  askToSave: () => ipcRenderer.invoke('ask-to-save'),
  close: () => ipcRenderer.invoke('close'),
  findSessionFolder: (sessionId) => ipcRenderer.invoke('find-session-folder', sessionId),
  checkForUpdates: (cards) => ipcRenderer.invoke('check-for-updates', cards),
  cancelCheck: () => ipcRenderer.invoke('cancel-check'),
  lookUpConnections: (source) => ipcRenderer.invoke('look-up-connections', source),
  hasFinishedSetup: () => ipcRenderer.invoke('has-finished-setup'),
  finishSetup: () => ipcRenderer.invoke('finish-setup'),
  startTerminal: (id, request, size) => ipcRenderer.invoke('start-terminal', id, request, size),
  writeTerminal: (id, data) => ipcRenderer.invoke('write-terminal', id, data),
  resizeTerminal: (id, size) => ipcRenderer.invoke('resize-terminal', id, size),
  stopTerminal: (id) => ipcRenderer.invoke('stop-terminal', id),
  onTerminalData: subscribe('terminal-data'),
  onTerminalExit: subscribe('terminal-exit'),
  getThemePreference: () => ipcRenderer.invoke('get-theme-preference'),
  onThemePreference: subscribe('theme-preference'),
  logError: (message, context) => ipcRenderer.invoke('log-error', message, context),
}

contextBridge.exposeInMainWorld('api', api)
