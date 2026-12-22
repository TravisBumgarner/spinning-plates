import { log } from './log'
import { toBoard, useStore } from './store'

/**
 * Nothing on a card changes here. What Claude finds waits for someone to apply it.
 * Resolves false when there is no outcome to show, because it was stopped.
 */
export const checkForUpdates = async (): Promise<boolean> => {
  const { loads, setCheck, addSuggestions } = useStore.getState()
  const startedAt = new Date().toISOString()
  const cards = toBoard(useStore.getState()).cards.filter(
    ({ status }) => status !== 'Done' && status !== 'Unchanged',
  )
  setCheck({ isRunning: true, error: null, problems: [] })
  try {
    const result = await window.api.checkForUpdates(cards)
    // Another board may have been opened in the meantime.
    if (useStore.getState().loads !== loads) return false
    setCheck({ isRunning: false, error: null, problems: result?.problems ?? [] })
    if (result) addSuggestions(result, startedAt)
    return result !== null
  } catch (error) {
    log.error(error, { action: 'checkForUpdates' })
    if (useStore.getState().loads !== loads) return false
    setCheck({ isRunning: false, error: 'The check didn’t finish', problems: [] })
    return true
  }
}
