import { open, readdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'

const PROJECTS = path.join(homedir(), '.claude', 'projects')
/** The folder is recorded near the top, and session files can be very large. */
const HEAD_BYTES = 512 * 1024

const readHead = async (file: string): Promise<string> => {
  const handle = await open(file)
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(HEAD_BYTES), 0, HEAD_BYTES, 0)
    return buffer.toString('utf8', 0, bytesRead)
  } finally {
    await handle.close()
  }
}

/** Where a Claude Code session ran. It can only be resumed from that folder. */
export const findSessionFolder = async (sessionId: string): Promise<string> => {
  const projects = await readdir(PROJECTS).catch(() => [])
  for (const project of projects) {
    const head = await readHead(path.join(PROJECTS, project, `${sessionId}.jsonl`)).catch(() => '')
    const folder = head.match(/"cwd":("(?:[^"\\]|\\.)*")/)?.[1]
    if (folder) return JSON.parse(folder)
  }
  return ''
}
