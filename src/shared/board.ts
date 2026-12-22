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

/** Words straight on the board. */
const textSchema = z.object({
  id: z.string(),
  text: z.string(),
  size: z.enum(['heading', 'note']),
  x: z.number(),
  y: z.number(),
})

/** A named frame. It holds whatever sits inside it, so cards do not record their group. */
const groupSchema = z.object({
  id: z.string(),
  title: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
})

const arrowSchema = z.object({
  id: z.string(),
  from: z.string(),
  to: z.string(),
  /** `before`: `from` must happen first. `related`: a plain line with no order. */
  kind: z.enum(['before', 'related']).default('before'),
})

export const boardSchema = z.object({
  version: z.literal(1),
  cards: z.array(cardSchema),
  arrows: z.array(arrowSchema),
  texts: z.array(textSchema).default([]),
  groups: z.array(groupSchema).default([]),
})

export type Status = (typeof STATUSES)[number]
export type Board = z.infer<typeof boardSchema>
export type BoardCard = Board['cards'][number]
export type CardData = Omit<BoardCard, 'id' | 'x' | 'y'>
export type BoardText = Board['texts'][number]
export type BoardGroup = Board['groups'][number]
export type Arrow = Board['arrows'][number]
export type ArrowKind = Arrow['kind']
export type Link = BoardCard['links'][number]
export type Ask = BoardCard['asks'][number]
export type Session = BoardCard['sessions'][number]

export const EMPTY_BOARD: Board = { version: 1, cards: [], arrows: [], texts: [], groups: [] }

export const EMPTY_CARD: CardData = {
  title: '',
  status: 'To Do',
  owner: '',
  notes: '',
  links: [],
  asks: [],
  sessions: [],
}
