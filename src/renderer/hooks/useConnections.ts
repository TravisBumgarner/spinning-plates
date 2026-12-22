import { useCallback, useEffect, useState } from 'react'
import {
  APP_IDS,
  type AppId,
  type ConnectionSource,
  type ConnectionState,
  connectionSourceSchema,
  sourceOf,
} from '@/shared/connections'
import { log } from '../log'
import { useTerminals } from '../terminals'

export type AppState = ConnectionState | 'checking' | 'failed'
type AppStates = Record<AppId, AppState>

const fill = (source: ConnectionSource, state: AppState): Partial<AppStates> =>
  Object.fromEntries(APP_IDS.filter((id) => sourceOf(id) === source).map((id) => [id, state]))

/** Which apps are logged in, looked up again whenever a login ends. */
export const useConnections = () => {
  const [states, setStates] = useState<AppStates>({
    claude: 'checking',
    github: 'checking',
    slack: 'checking',
    linear: 'checking',
    front: 'checking',
  })
  const endedLogin = useTerminals((state) => state.endedLogin)
  const closeLogin = useTerminals((state) => state.closeLogin)

  const look = useCallback(async (source: ConnectionSource) => {
    setStates((current) => ({ ...current, ...fill(source, 'checking') }))
    try {
      const found = await window.api.lookUpConnections(source)
      setStates((current) => ({ ...current, ...found }))
      return found
    } catch (error) {
      log.error(error, { action: 'lookUpConnections', source })
      setStates((current) => ({ ...current, ...fill(source, 'failed') }))
      return {}
    }
  }, [])

  useEffect(() => {
    for (const source of connectionSourceSchema.options) void look(source)
  }, [look])

  useEffect(() => {
    if (!endedLogin) return
    const { app } = endedLogin
    void look(sourceOf(app)).then((found) => {
      if (found[app] !== 'connected') return
      closeLogin(app)
      // The connectors belong to the Claude account that just logged in.
      if (app === 'claude') void look('connectors')
    })
  }, [endedLogin, look, closeLogin])

  return { states, lookAgain: (app: AppId) => void look(sourceOf(app)) }
}
