import type { EditCommand, FileCommand } from '@/shared/api'
import { isTyping } from './focus'
import { log } from './log'
import { isDirty, selectedCards, toBoard, useStore } from './store'
import { GRID_GAP } from './styles/styleConsts'

const AUTOSAVE_DELAY = 800

let autosaveTimer: number | undefined
let lastSave: Promise<boolean> = Promise.resolve(true)

const write = async (how: 'save' | 'saveAs'): Promise<boolean> => {
  const state = useStore.getState()
  if (state.screen !== 'board' || (how === 'save' && !isDirty(state))) return true
  const isSaved = await window.api[how](toBoard(state))
  if (isSaved) state.markSaved(state.revision)
  else if (how === 'save') state.markSaveFailed()
  return isSaved
}

/** One at a time, so an older version can never land on top of a newer one. */
const save = (how: 'save' | 'saveAs' = 'save'): Promise<boolean> => {
  window.clearTimeout(autosaveTimer)
  lastSave = lastSave
    .then(() => write(how))
    .catch((error) => {
      log.error(error, { how })
      return false
    })
  return lastSave
}

/** Resolves false when the person backed out and the board must stay as it is. */
const settleChanges = async (): Promise<boolean> => {
  if (await save()) return true
  const answer = await window.api.askToSave()
  if (answer === 'save') return save('saveAs')
  return answer === 'discard'
}

const run = async (command: FileCommand, path?: string): Promise<void> => {
  if (command === 'save' || command === 'save-as') {
    if (useStore.getState().screen !== 'board') return
    const needsPlace = command === 'save-as' || (await window.api.isDraft())
    await save(needsPlace ? 'saveAs' : 'save')
    return
  }
  if (!(await settleChanges())) return
  if (command === 'close') {
    await window.api.close()
  } else if (command === 'home') {
    await window.api.goHome()
    useStore.getState().load(null)
  } else if (command === 'new') {
    await window.api.startNew()
    useStore.getState().load({ version: 1, cards: [], arrows: [] })
  } else {
    const board = await window.api.open(path)
    if (board) useStore.getState().load(board)
  }
}

let isBusy = false

export const runCommand = async (command: FileCommand, path?: string): Promise<void> => {
  // A second Cmd+S while a dialog is open would stack another one behind it.
  if (isBusy) return
  isBusy = true
  try {
    await run(command, path)
  } catch (error) {
    log.error(error, { command })
  } finally {
    isBusy = false
  }
}

const runEdit = (command: EditCommand): void => {
  const { undo, redo, selectAll, insert } = useStore.getState()
  if (isTyping()) {
    // The browser keeps its own history for each text field.
    if (command === 'undo' || command === 'redo') document.execCommand(command)
    if (command === 'select-all') document.execCommand('selectAll')
    return
  }
  if (command === 'undo') undo()
  if (command === 'redo') redo()
  if (command === 'select-all') selectAll(true)
  if (command === 'duplicate') {
    const picked = selectedCards(useStore.getState())
    if (picked.cards.length > 0) insert(picked, { x: GRID_GAP, y: GRID_GAP })
  }
}

/** Lives outside React so saving and closing still work when the page has crashed. */
export const startCommands = (): void => {
  // The page always starts on the home screen, but a reload leaves the last file open.
  void window.api.goHome()
  void window.api.setDirty(false)
  window.api.onCommand((command) => {
    switch (command) {
      case 'undo':
      case 'redo':
      case 'duplicate':
      case 'select-all':
        runEdit(command)
        break
      case 'home':
      case 'new':
      case 'open':
      case 'save':
      case 'save-as':
      case 'close':
        void runCommand(command)
    }
  })
  useStore.subscribe((state, previous) => {
    if (isDirty(state) !== isDirty(previous)) void window.api.setDirty(isDirty(state))
    if (isDirty(state) && state.revision !== previous.revision) {
      window.clearTimeout(autosaveTimer)
      autosaveTimer = window.setTimeout(() => void save(), AUTOSAVE_DELAY)
    }
  })
}
