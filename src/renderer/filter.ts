import type { CardData } from '@/shared/board'
import { nameOfUrl } from './links'

/** `status:` and `owner:` are followed by the value to show. */
export type Show = 'all' | 'blocked' | 'mine' | `status:${string}` | `owner:${string}`

const searchText = ({ title, status, owner, notes, links, asks, sessions }: CardData): string =>
  [
    title,
    status,
    owner,
    notes,
    ...links.flatMap(({ label, url }) => [label, nameOfUrl(url), url]),
    ...asks.flatMap(({ person, need, url }) => [person, need, url]),
    ...sessions.map(({ sessionId }) => sessionId),
  ]
    .join('\n')
    .toLowerCase()

export const isMatch = (
  card: CardData,
  isBlocked: boolean,
  { query, show }: { query: string; show: Show },
): boolean => {
  const isShown =
    show === 'all' ||
    (show === 'blocked' && isBlocked) ||
    (show === 'mine' && !card.owner) ||
    show === `status:${card.status}` ||
    (card.owner !== '' && show === `owner:${card.owner}`)
  if (!isShown) return false
  const text = searchText(card)
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word))
}
