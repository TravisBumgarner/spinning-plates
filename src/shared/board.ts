import { z } from 'zod'

export const STATUSES = [
  'To Do',
  'In Progress',
  'To Discuss',
  'Awaiting Input',
  'More Detail',
  'Done',
  'Unchanged',
] as const

const linkSchema = z.object({ id: z.string(), url: z.string(), label: z.string() })

/** Something needed from someone else, and where it was asked. */
const askSchema = z.object({
  id: z.string(),
  person: z.string(),
  need: z.string(),
  url: z.string(),
  hasReplied: z.boolean(),
})

/** `folder` is empty when Claude has no record of the session on this Mac. */
const sessionSchema = z.object({ id: z.string(), sessionId: z.uuid(), folder: z.string() })

const cardSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.enum(STATUSES),
  x: z.number(),
  y: z.number(),
  // Defaults let boards saved before these existed still open.
  owner: z.string().default(''),
  notes: z.string().default(''),
  links: z.array(linkSchema).default([]),
  asks: z.array(askSchema).default([]),
  sessions: z.array(sessionSchema).default([]),
})

export const boardSchema = z.object({
  version: z.literal(1),
  cards: z.array(cardSchema),
  /** `from` must happen before `to`. */
  arrows: z.array(z.object({ id: z.string(), from: z.string(), to: z.string() })),
})

export type Status = (typeof STATUSES)[number]
export type Board = z.infer<typeof boardSchema>
export type BoardCard = Board['cards'][number]
export type CardData = Omit<BoardCard, 'id' | 'x' | 'y'>
export type Link = BoardCard['links'][number]
export type Ask = BoardCard['asks'][number]
export type Session = BoardCard['sessions'][number]

export const EMPTY_CARD: CardData = {
  title: '',
  status: 'To Do',
  owner: '',
  notes: '',
  links: [],
  asks: [],
  sessions: [],
}
