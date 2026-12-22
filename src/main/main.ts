import { existsSync } from 'node:fs'
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, shell } from 'electron'
import log from 'electron-log/main'
import { UpdateSourceType, updateElectronApp } from 'update-electron-app'
import { z } from 'zod'
import type { Command, EditCommand, RecentBoard } from '@/shared/api'
import { type Board, boardSchema } from '@/shared/board'
import { connectionSourceSchema, terminalRequestSchema } from '@/shared/connections'
import { resolveColor } from '@/shared/scales'
import { THEME_IDS, THEMES, type ThemePreference } from '@/shared/themes'
import { cancelCheck, checkForUpdates } from './checkForUpdates'
import { findSessionFolder } from './claudeSessions'
import { shellEnvironment } from './commandLine'
import { lookUpConnections } from './connections'
import {
  addRecent,
  finishSetup,
  forgetRecent,
  getRecents,
  getThemePreference,
  hasFinishedSetup,
  setThemePreference,
} from './settings'
import {
  resizeTerminal,
  startTerminal,
  stopAllTerminals,
  stopTerminal,
  writeTerminal,
} from './terminals'

const FILTERS = [{ name: 'Spinning Plates board', extensions: ['plates'] }]

let mainWindow: BrowserWindow | null = null
let filePath: string | null = null
let isDirty = false

const nameOf = (target: string) => path.basename(target, '.plates')
const boardName = () => (filePath ? nameOf(filePath) : 'Untitled')

const draftsFolder = () => path.join(app.getPath('userData'), 'Drafts')
const isDraft = (target: string | null) =>
  target !== null && path.dirname(target) === draftsFolder()

const newDraftPath = (): string => {
  for (let number = 1; ; number += 1) {
    const name = number === 1 ? 'Untitled' : `Untitled ${number}`
    const target = path.join(draftsFolder(), `${name}.plates`)
    if (!existsSync(target)) return target
  }
}

const setFile = (next: string | null) => {
  filePath = next
  mainWindow?.setTitle(boardName())
  mainWindow?.setRepresentedFilename(isDraft(next) ? '' : (next ?? ''))
}

const showError = (title: string, error: unknown) => {
  log.error(title, error)
  dialog.showErrorBox(title, error instanceof Error ? error.message : String(error))
}

// Written beside the original and swapped in, so a crash mid-write cannot truncate a board.
const writeBoard = async (target: string, board: Board) => {
  await mkdir(path.dirname(target), { recursive: true })
  const temporary = `${target}.tmp`
  await writeFile(temporary, `${JSON.stringify(board, null, 2)}\n`)
  await rename(temporary, target)
}

const readBoard = async (target: string): Promise<Board> =>
  boardSchema.parse(JSON.parse(await readFile(target, 'utf8')))

const describeRecent = async (target: string): Promise<RecentBoard> => {
  const [board, stats] = await Promise.all([
    readBoard(target).catch(() => null),
    stat(target).catch(() => null),
  ])
  return {
    path: target,
    name: nameOf(target),
    folder: path.dirname(target).replace(homedir(), '~'),
    modifiedAt: stats?.mtimeMs ?? null,
    isDraft: isDraft(target),
    board,
  }
}

/** A board double-clicked in Finder. */
let requestedPath: string | null = null

/** The page may only name files on the home screen or picked in Finder. */
const parseRecent = (target: unknown): string =>
  z
    .string()
    .refine(
      (value) => value === requestedPath || getRecents().includes(value),
      'Not a recent board',
    )
    .parse(target)

const send = (command: Command) => mainWindow?.webContents.send('command', command)

const pickBoard = async (): Promise<string | null> => {
  if (!mainWindow) return null
  const result = await dialog.showOpenDialog(mainWindow, {
    filters: FILTERS,
    properties: ['openFile'],
  })
  return result.canceled ? null : (result.filePaths[0] ?? null)
}

ipcMain.handle('open', async (_event, requested: unknown) => {
  const target = requested === undefined ? await pickBoard() : parseRecent(requested)
  if (!target) return null
  try {
    const board = await readBoard(target)
    setFile(target)
    addRecent(target)
    return board
  } catch (error) {
    showError(`Could not open ${path.basename(target)}`, error)
    return null
  }
})

ipcMain.handle('take-open-request', () => requestedPath)

ipcMain.handle('save', async (_event, input: unknown) => {
  try {
    if (!filePath) throw new Error('No board is open')
    const target = filePath
    await writeBoard(target, boardSchema.parse(input))
    if (getRecents()[0] !== target) addRecent(target)
    return true
  } catch (error) {
    // The page shows this itself; a dialog here would reappear with every autosave.
    log.error('Could not save', error)
    return false
  }
})

ipcMain.handle('save-as', async (_event, input: unknown) => {
  if (!mainWindow) return false
  try {
    const board = boardSchema.parse(input)
    const previous = filePath
    const result = await dialog.showSaveDialog(mainWindow, {
      defaultPath: previous && !isDraft(previous) ? previous : `${boardName()}.plates`,
      filters: FILTERS,
    })
    if (result.canceled || !result.filePath) return false
    await writeBoard(result.filePath, board)
    setFile(result.filePath)
    if (previous && isDraft(previous) && previous !== result.filePath) {
      await rm(previous, { force: true })
      forgetRecent(previous)
    }
    addRecent(result.filePath)
    return true
  } catch (error) {
    showError('Could not save this board', error)
    return false
  }
})

ipcMain.handle('is-draft', () => isDraft(filePath))
ipcMain.handle('start-new', () => setFile(newDraftPath()))

ipcMain.handle('go-home', () => {
  setFile(null)
  mainWindow?.setTitle(app.name)
})

ipcMain.handle('list-recents', () => Promise.all(getRecents().map(describeRecent)))
ipcMain.handle('forget-recent', (_event, target: unknown) => forgetRecent(parseRecent(target)))
ipcMain.handle('show-in-finder', (_event, target: unknown) =>
  shell.showItemInFolder(parseRecent(target)),
)

ipcMain.handle('set-dirty', (_event, dirty: unknown) => {
  isDirty = z.boolean().parse(dirty)
  mainWindow?.setDocumentEdited(isDirty)
})

ipcMain.handle('ask-to-save', async () => {
  if (!mainWindow) return 'cancel'
  const { response } = await dialog.showMessageBox(mainWindow, {
    type: 'warning',
    message: `${boardName()} couldn’t be saved`,
    detail: 'Your latest changes will be lost unless you save them somewhere else.',
    buttons: ['Save As…', 'Cancel', 'Discard Changes'],
    defaultId: 0,
    cancelId: 1,
  })
  return (['save', 'cancel', 'discard'] as const)[response]
})

ipcMain.handle('close', () => mainWindow?.destroy())

ipcMain.handle('find-session-folder', (_event, sessionId: unknown) =>
  findSessionFolder(z.uuid().parse(sessionId)),
)

ipcMain.handle('check-for-updates', (_event, cards: unknown) =>
  checkForUpdates(boardSchema.shape.cards.parse(cards)),
)
ipcMain.handle('cancel-check', cancelCheck)

ipcMain.handle('look-up-connections', (_event, source: unknown) =>
  lookUpConnections(connectionSourceSchema.parse(source)),
)
ipcMain.handle('has-finished-setup', hasFinishedSetup)
ipcMain.handle('finish-setup', finishSetup)

const terminalId = z.uuid()
const terminalSize = z.object({ cols: z.int().positive(), rows: z.int().positive() })

ipcMain.handle('start-terminal', (event, id: unknown, request: unknown, size: unknown) => {
  const key = terminalId.parse(id)
  const page = event.sender
  const sendTo = (channel: string, value: unknown) => {
    if (!page.isDestroyed()) page.send(channel, value)
  }
  return startTerminal(key, terminalRequestSchema.parse(request), terminalSize.parse(size), {
    onData: (data) => sendTo('terminal-data', { id: key, data }),
    onExit: () => sendTo('terminal-exit', key),
  })
})
ipcMain.handle('write-terminal', (_event, id: unknown, data: unknown) =>
  writeTerminal(terminalId.parse(id), z.string().parse(data)),
)
ipcMain.handle('resize-terminal', (_event, id: unknown, size: unknown) =>
  resizeTerminal(terminalId.parse(id), terminalSize.parse(size)),
)
ipcMain.handle('stop-terminal', (_event, id: unknown) => stopTerminal(terminalId.parse(id)))

ipcMain.handle('get-theme-preference', getThemePreference)

ipcMain.handle('log-error', (_event, message: unknown, context: unknown) => {
  log.error(z.string().parse(message), context)
})

ipcMain.handle('move-to-trash', async (_event, requested: unknown) => {
  const target = parseRecent(requested)
  try {
    await shell.trashItem(target)
    forgetRecent(target)
  } catch (error) {
    showError(`Could not move ${path.basename(target)} to the Trash`, error)
  }
})

const canvasColor = () => {
  const preference = getThemePreference()
  const systemTheme = nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
  return resolveColor(THEMES[preference === 'system' ? systemTheme : preference].colors.canvas)
}

// Also decides what the page's `prefers-color-scheme` and the native dialogs use.
const applyTheme = () => {
  const preference = getThemePreference()
  nativeTheme.themeSource = preference === 'system' ? 'system' : THEMES[preference].mode
}

const themeItem = (label: string, preference: ThemePreference) => ({
  label,
  type: 'radio' as const,
  checked: getThemePreference() === preference,
  click: () => {
    setThemePreference(preference)
    applyTheme()
    mainWindow?.setBackgroundColor(canvasColor())
    mainWindow?.webContents.send('theme-preference', preference)
  },
})

/** For keys the save dialog's own text field needs too, which would otherwise never get them. */
const editCommand = (label: string, accelerator: string, name: EditCommand, action: string) => ({
  label,
  accelerator,
  click: () => {
    if (mainWindow?.webContents.isFocused()) send(name)
    else if (process.platform === 'darwin') Menu.sendActionToFirstResponder(action)
  },
})

const command = (label: string, accelerator: string | undefined, name: Command) => ({
  label,
  accelerator,
  click: () => send(name),
})

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    title: app.name,
    // Shown until the page paints, so a dark theme does not open with a white flash.
    backgroundColor: canvasColor(),
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  })
  // The page's own <title> would otherwise replace the file name.
  mainWindow.on('page-title-updated', (event) => event.preventDefault())
  mainWindow.on('close', (event) => {
    if (!isDirty) return
    event.preventDefault()
    send('close')
  })
  mainWindow.on('closed', () => {
    stopAllTerminals()
    cancelCheck()
    mainWindow = null
  })
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    log.error('The window crashed', details)
    // Nothing is left to answer the save prompt, which would make the window impossible to close.
    isDirty = false
  })
  // Links on cards open in the browser; the window itself never leaves the app.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  mainWindow.webContents.on('will-navigate', (event) => {
    if (event.url !== mainWindow?.webContents.getURL()) event.preventDefault()
  })

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    void mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL)
  } else {
    void mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    )
  }
}

log.initialize()
log.errorHandler.startCatching()
applyTheme()

updateElectronApp({
  // The update service only matches the all-lowercase repo path.
  updateSource: {
    type: UpdateSourceType.ElectronPublicUpdateService,
    repo: 'travisbumgarner/spinning-plates',
  },
  logger: log,
})

Menu.setApplicationMenu(
  Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' as const }] : []),
    {
      label: 'File',
      submenu: [
        command('New Board', 'CmdOrCtrl+N', 'new'),
        command('Open…', 'CmdOrCtrl+O', 'open'),
        command('Home', 'CmdOrCtrl+Shift+H', 'home'),
        { type: 'separator' },
        command('Save', 'CmdOrCtrl+S', 'save'),
        command('Save As…', 'CmdOrCtrl+Shift+S', 'save-as'),
        { type: 'separator' },
        { role: 'close' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        editCommand('Undo', 'CmdOrCtrl+Z', 'undo', 'undo:'),
        editCommand('Redo', 'CmdOrCtrl+Shift+Z', 'redo', 'redo:'),
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        command('Duplicate', 'CmdOrCtrl+D', 'duplicate'),
        { type: 'separator' },
        editCommand('Select All', 'CmdOrCtrl+A', 'select-all', 'selectAll:'),
        command('Group Selection', 'CmdOrCtrl+G', 'group'),
        { type: 'separator' },
        command('Find…', 'CmdOrCtrl+F', 'find'),
      ],
    },
    {
      label: 'View',
      submenu: [
        command('Zoom In', 'CmdOrCtrl+=', 'zoom-in'),
        command('Zoom Out', 'CmdOrCtrl+-', 'zoom-out'),
        command('Actual Size', 'CmdOrCtrl+0', 'zoom-reset'),
        command('Zoom to Fit', undefined, 'zoom-fit'),
        { type: 'separator' },
        {
          label: 'Theme',
          submenu: [
            themeItem('Match System', 'system'),
            { type: 'separator' },
            ...THEME_IDS.map((id) => themeItem(THEMES[id].name, id)),
          ],
        },
      ],
    },
    // Reloading throws away unsaved cards, so it is a development tool only.
    ...(app.isPackaged
      ? []
      : [
          {
            label: 'Develop',
            submenu: [{ role: 'reload' as const }, { role: 'toggleDevTools' as const }],
          },
        ]),
    { role: 'windowMenu' },
  ]),
)

// Fires before the window exists when the double-click is what started the app.
app.on('open-file', (event, target) => {
  event.preventDefault()
  requestedPath = target
  mainWindow?.webContents.send('open-request', target)
})

// Takes about a second, so it is ready before the first terminal needs it.
void shellEnvironment()
void app.whenReady().then(createWindow)
app.on('window-all-closed', () => app.quit())
