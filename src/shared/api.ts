import type { Board } from './board'
import type { ThemePreference } from './themes'

export type FileCommand = 'home' | 'new' | 'open' | 'save' | 'save-as' | 'close'
export type EditCommand = 'undo' | 'redo' | 'duplicate' | 'select-all'
export type ViewCommand = 'zoom-in' | 'zoom-out' | 'zoom-reset' | 'zoom-fit'
export type Command = FileCommand | EditCommand | ViewCommand

export type RecentBoard = {
  path: string
  name: string
  folder: string
  modifiedAt: number | null
  /** Null when the file was moved, deleted or cannot be read. */
  board: Board | null
}

export type Api = {
  onCommand: (handler: (command: Command) => void) => () => void
  /** Null when the picker was canceled or the file could not be read. */
  open: (path?: string) => Promise<Board | null>
  /** False when canceled or failed; the board is still unsaved. */
  save: (board: Board, saveAs: boolean) => Promise<boolean>
  startNew: () => Promise<void>
  goHome: () => Promise<void>
  /** Most recently opened first. */
  listRecents: () => Promise<RecentBoard[]>
  /** Only takes the board off the home screen; the file stays. */
  forgetRecent: (path: string) => Promise<void>
  showInFinder: (path: string) => Promise<void>
  setDirty: (dirty: boolean) => Promise<void>
  askToSave: () => Promise<'save' | 'discard' | 'cancel'>
  close: () => Promise<void>
  getThemePreference: () => Promise<ThemePreference>
  onThemePreference: (handler: (preference: ThemePreference) => void) => () => void
  logError: (message: string, context: Record<string, unknown>) => Promise<void>
}

declare global {
  interface Window {
    api: Api
  }
}
