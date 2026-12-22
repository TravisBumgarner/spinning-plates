import { z } from 'zod'

export const APP_IDS = ['claude', 'github', 'slack', 'linear', 'front'] as const
export type AppId = (typeof APP_IDS)[number]

/** `missing` means there is nothing to log in to yet: not installed, or not added to Claude. */
export type ConnectionState = 'connected' | 'needs-login' | 'missing'

export type Connection = { id: AppId; state: ConnectionState }

export const terminalRequestSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('session'), sessionId: z.uuid(), folder: z.string().min(1) }),
  z.object({ kind: z.literal('login'), app: z.enum(APP_IDS) }),
])

/** The page asks for one of these by name, and never sends a command to run. */
export type TerminalRequest = z.infer<typeof terminalRequestSchema>
