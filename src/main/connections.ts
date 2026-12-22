import type { AppId, ConnectionSource, ConnectionState, Connections } from '@/shared/connections'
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

const lookUpConnectors = async (): Promise<Connections> => {
  const list = await run('claude', ['mcp', 'list'], { timeout: TIMEOUT }).catch((error) => {
    if (isMissing(error)) return ''
    throw error
  })
  return {
    slack: connectorState(list, CONNECTORS.slack),
    linear: connectorState(list, CONNECTORS.linear),
    front: connectorState(list, CONNECTORS.front),
  }
}

export const lookUpConnections = async (source: ConnectionSource): Promise<Connections> => {
  if (source === 'claude') return { claude: await checkLogin('claude', ['auth', 'status']) }
  if (source === 'github') return { github: await checkLogin('gh', ['auth', 'status']) }
  return lookUpConnectors()
}
