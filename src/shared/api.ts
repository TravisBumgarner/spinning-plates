import type { Board, BoardCard, CheckResult } from './board'
import type { ConnectionSource, Connections, TerminalRequest } from './connections'
import type { ThemePreference } from './themes'

export type FileCommand = 'home' | 'new' | 'open' | 'save' | 'save-as' | 'close'
export type EditCommand = 'undo' | 'redo' | 'duplicate' | 'select-all' | 'group'
export type ViewCommand = 'zoom-in' | 'zoom-out' | 'zoom-reset' | 'zoom-fit' | 'find'
export type Command = FileCommand | EditCommand | ViewCommand

export type RecentBoard = {
  path: string
  name: string
  folder: string
  modifiedAt: number | null
  /** Never given a place of its own, so the app is keeping it. */
  isDraft: boolean
  /** Null when the file was moved, deleted or cannot be read. */
  board: Board | null
}

type TerminalSize = { cols: number; rows: number }

export type Api = {
  /** A board opened from Finder. */
  onOpenRequest: (handler: (path: string) => void) => () => void
  /** The board that was double-clicked to start the app, if any. */
  takeOpenRequest: () => Promise<string | null>
  onCommand: (handler: (command: Command) => void) => () => void
  /** Null when the picker was canceled or the file could not be read. */
  open: (path?: string) => Promise<Board | null>
  /** Writes to the open file without asking anything. False when it failed. */
  save: (board: Board) => Promise<boolean>
  /** Asks where to put it. False when canceled or failed. */
  saveAs: (board: Board) => Promise<boolean>
  isDraft: () => Promise<boolean>
  startNew: () => Promise<void>
  goHome: () => Promise<void>
  /** Most recently opened first. */
  listRecents: () => Promise<RecentBoard[]>
  /** Only takes the board off the home screen; the file stays. */
  forgetRecent: (path: string) => Promise<void>
  showInFinder: (path: string) => Promise<void>
  moveToTrash: (path: string) => Promise<void>
  setDirty: (dirty: boolean) => Promise<void>
  /** Only for when autosave has failed and the window is about to lose the board. */
  askToSave: () => Promise<'save' | 'discard' | 'cancel'>
  close: () => Promise<void>
  /** Empty when Claude has no record of the session on this Mac. */
  findSessionFolder: (sessionId: string) => Promise<string>
  /** Null when canceled. */
  checkForUpdates: (cards: BoardCard[]) => Promise<CheckResult | null>
  cancelCheck: () => Promise<void>
  lookUpConnections: (source: ConnectionSource) => Promise<Connections>
  hasFinishedSetup: () => Promise<boolean>
  finishSetup: () => Promise<void>
  startTerminal: (id: string, request: TerminalRequest, size: TerminalSize) => Promise<void>
  writeTerminal: (id: string, data: string) => Promise<void>
  resizeTerminal: (id: string, size: TerminalSize) => Promise<void>
  stopTerminal: (id: string) => Promise<void>
  onTerminalData: (handler: (event: { id: string; data: string }) => void) => () => void
  onTerminalExit: (handler: (id: string) => void) => () => void
  getThemePreference: () => Promise<ThemePreference>
  onThemePreference: (handler: (preference: ThemePreference) => void) => () => void
  logError: (message: string, context: Record<string, unknown>) => Promise<void>
}

declare global {
  interface Window {
    api: Api
  }
}
