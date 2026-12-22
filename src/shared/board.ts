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

export const boardSchema = z.object({
  version: z.literal(1),
  cards: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      status: z.enum(STATUSES),
      x: z.number(),
      y: z.number(),
    }),
  ),
  /** `from` must happen before `to`. */
  arrows: z.array(z.object({ id: z.string(), from: z.string(), to: z.string() })),
})

export type Status = (typeof STATUSES)[number]
export type Board = z.infer<typeof boardSchema>
