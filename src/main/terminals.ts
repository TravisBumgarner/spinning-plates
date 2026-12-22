import { stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { type IPty, spawn } from 'node-pty'
import type { TerminalRequest } from '@/shared/connections'
import { shellEnvironment } from './commandLine'
import { LOGIN_COMMANDS } from './connections'

type Size = { cols: number; rows: number }
type Handlers = { onData: (data: string) => void; onExit: () => void }

const terminals = new Map<string, IPty>()

export const startTerminal = async (
  id: string,
  request: TerminalRequest,
  size: Size,
  { onData, onExit }: Handlers,
): Promise<void> => {
  const isSession = request.kind === 'session'
  const folder = isSession ? request.folder : homedir()
  if (!(await stat(folder).catch(() => null))?.isDirectory()) {
    throw new Error(`The folder ${folder} is no longer there`)
  }
  const [command, ...args] = isSession
    ? ['claude', '--resume', request.sessionId]
    : LOGIN_COMMANDS[request.app]
  const env = await shellEnvironment()
  // Through env, because node-pty would look for the command on the app's own PATH.
  const terminal = spawn('/usr/bin/env', [command, ...args], {
    ...size,
    cwd: folder,
    env: { ...env, COLORTERM: 'truecolor' },
    name: 'xterm-256color',
  })
  terminals.set(id, terminal)
  terminal.onData(onData)
  terminal.onExit(() => {
    terminals.delete(id)
    onExit()
  })
}

export const writeTerminal = (id: string, data: string): void => terminals.get(id)?.write(data)

export const resizeTerminal = (id: string, { cols, rows }: Size): void =>
  terminals.get(id)?.resize(cols, rows)

export const stopTerminal = (id: string): void => terminals.get(id)?.kill()

export const stopAllTerminals = (): void => {
  for (const id of terminals.keys()) stopTerminal(id)
}
