import type { ConnectionInProgress } from '@xyflow/react'
import { CARD_HEIGHT, CARD_WIDTH } from './styles/styleConsts'

/** Shorter drags are more likely a slip than a request for a card. */
const MIN_DRAG = 40

/** Where a card made by dropping this arrow would go, or null if the drag was too short. */
export const newCardFrom = ({
  from,
  to,
  fromHandle,
}: Pick<ConnectionInProgress, 'from' | 'to' | 'fromHandle'>): { x: number; y: number } | null => {
  if (Math.hypot(to.x - from.x, to.y - from.y) < MIN_DRAG) return null
  return {
    x: to.x - CARD_WIDTH / 2,
    y: fromHandle.type === 'source' ? to.y : to.y - CARD_HEIGHT,
  }
}
