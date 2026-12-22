import log from 'electron-log/main'
import type { AppId, Connection, ConnectionState } from '@/shared/connections'
import { isMissing, run } from './commandLine'

const TIMEOUT = 45_000

/** Apps Claude reaches through the connectors on the person's claude.ai account. */
const CONNECTORS = {
  slack: 'claude.ai Slack',
  linear: 'claude.ai Linear',
  front: 'claude.ai Front',
}

export const LOGIN_COMMANDS: Record<AppId, [command: string, ...args: string[]]> = {
  claude: ['claude', 'auth', 'login'],
  github: ['gh', 'auth', 'login', '--web'],
  slack: ['claude', 'mcp', 'login', CONNECTORS.slack],
  linear: ['claude', 'mcp', 'login', CONNECTORS.linear],
  front: ['claude', 'mcp', 'login', CONNECTORS.front],
}

const checkLogin = async (command: string, args: string[]): Promise<ConnectionState> => {
  try {
    await run(command, args, { timeout: TIMEOUT })
    return 'connected'
  } catch (error) {
    return isMissing(error) ? 'missing' : 'needs-login'
  }
}

const connectorState = (list: string, name: string): ConnectionState => {
  const line = list.split('\n').find((candidate) => candidate.startsWith(`${name}:`))
  if (!line) return 'missing'
  return line.endsWith('Connected') ? 'connected' : 'needs-login'
}

export const listConnections = async (): Promise<Connection[]> => {
  const [claude, github, list] = await Promise.all([
    checkLogin('claude', ['auth', 'status']),
    checkLogin('gh', ['auth', 'status']),
    run('claude', ['mcp', 'list'], { timeout: TIMEOUT }).catch((error) => {
      log.error('Could not list connectors', error)
      return ''
    }),
  ])
  return [
    { id: 'claude', state: claude },
    { id: 'github', state: github },
    { id: 'slack', state: connectorState(list, CONNECTORS.slack) },
    { id: 'linear', state: connectorState(list, CONNECTORS.linear) },
    { id: 'front', state: connectorState(list, CONNECTORS.front) },
  ]
}
