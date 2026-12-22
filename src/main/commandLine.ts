import { spawn } from 'node:child_process'
import { app } from 'electron'

const PATH_MARK = '__PATH__'

/** Text that `command` prints. Rejects when it fails, times out or is canceled. */
const read = (
  command: string,
  args: string[],
  { env, input, timeout, signal }: RunOptions & { env: NodeJS.ProcessEnv },
): Promise<string> =>
  new Promise((resolve, reject) => {
    // Our own folder, so Claude does not pick up some project's instructions.
    const child = spawn(command, args, { env, timeout, signal, cwd: app.getPath('userData') })
    const output: Buffer[] = []
    const errors: Buffer[] = []
    child.stdout.on('data', (chunk) => output.push(chunk))
    child.stderr.on('data', (chunk) => errors.push(chunk))
    child.on('error', reject)
    child.on('close', (code) => {
      const text = Buffer.concat(output).toString('utf8')
      if (code === 0) resolve(text)
      else
        reject(
          new Error(
            Buffer.concat(errors).toString('utf8').trim() ||
              text.trim() ||
              `${command} stopped early`,
          ),
        )
    })
    child.stdin.on('error', () => {})
    child.stdin.end(input ?? '')
  })

type RunOptions = { input?: string; timeout?: number; signal?: AbortSignal }

const baseEnvironment = (): Record<string, string> =>
  Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] =>
        // Left over when the app was itself started from a Claude session.
        entry[1] !== undefined && !entry[0].startsWith('CLAUDE'),
    ),
  )

let environment: Promise<Record<string, string>> | null = null

/** Apps opened from Finder do not get the PATH set up in the person's shell. */
export const shellEnvironment = (): Promise<Record<string, string>> => {
  environment ??= (async () => {
    const env = baseEnvironment()
    const shell = env.SHELL ?? '/bin/zsh'
    const print = `printf '${PATH_MARK}%s${PATH_MARK}' "$PATH"`
    const output = await read(shell, ['-ilc', print], { env, timeout: 10_000 }).catch(() => '')
    const path = output.split(PATH_MARK)[1]
    return path ? { ...env, PATH: path } : env
  })()
  return environment
}

export const run = async (
  command: string,
  args: string[],
  options: RunOptions = {},
): Promise<string> => read(command, args, { ...options, env: await shellEnvironment() })

export const isMissing = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === 'ENOENT'
