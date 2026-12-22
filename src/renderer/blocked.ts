import type { Edge } from '@xyflow/react'
import { type BoardNode, isCard } from './store'

/** What each unfinished card is waiting for. A card with nothing in its way is left out. */
export const findBlockers = (nodes: BoardNode[], edges: Edge[]): Map<string, string[]> => {
  const cards = nodes.filter(isCard).filter(({ data }) => !isSettled(data.status))
  const unfinished = new Map(cards.map((card) => [card.id, card]))
  const blockers = new Map<string, string[]>()
  const add = (id: string, reason: string) =>
    blockers.set(id, [...(blockers.get(id) ?? []), reason])

  for (const { id, data } of cards) {
    for (const ask of data.asks) if (!ask.hasReplied) add(id, `${ask.person || 'Someone'} to reply`)
  }
  for (const { source, target, type } of edges) {
    const earlier = unfinished.get(source)
    if (type !== 'related' && earlier && unfinished.has(target)) {
      add(target, earlier.data.title || 'Untitled card')
    }
  }
  return blockers
}

/** An unchanged thing is only there for context, so nothing waits on it. */
const isSettled = (status: string): boolean => status === 'Done' || status === 'Unchanged'
