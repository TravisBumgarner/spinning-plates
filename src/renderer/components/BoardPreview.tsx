import { useTheme } from '@mui/material/styles'
import type { Board } from '@/shared/board'
import { CARD_HEIGHT, CARD_WIDTH, RADIUS, SPACING } from '../styles/styleConsts'

/** Keeps a board with one or two cards from filling the whole tile. */
const MIN_WIDTH = CARD_WIDTH * 4
const MIN_HEIGHT = MIN_WIDTH / 2

/** The shape of a board in its status colors, too small to read on purpose. */
export default function BoardPreview({ board }: { board: Board }) {
  const { app } = useTheme()
  const boxes = [
    ...board.groups,
    ...board.cards.map(({ x, y }) => ({ x, y, width: CARD_WIDTH, height: CARD_HEIGHT })),
  ]
  if (boxes.length === 0) return null

  const left = Math.min(...boxes.map(({ x }) => x))
  const top = Math.min(...boxes.map(({ y }) => y))
  const width = Math.max(...boxes.map(({ x, width }) => x + width)) - left
  const height = Math.max(...boxes.map(({ y, height }) => y + height)) - top
  const viewWidth = Math.max(width, MIN_WIDTH) + SPACING.xl * 2
  const viewHeight = Math.max(height, MIN_HEIGHT) + SPACING.xl * 2
  const viewBox = [
    left - (viewWidth - width) / 2,
    top - (viewHeight - height) / 2,
    viewWidth,
    viewHeight,
  ].join(' ')
  const cards = new Map(board.cards.map((card) => [card.id, card]))

  return (
    <svg viewBox={viewBox} width="100%" height="100%" aria-hidden="true">
      {board.groups.map(({ id, x, y, width: groupWidth, height: groupHeight }) => (
        <rect
          key={id}
          x={x}
          y={y}
          width={groupWidth}
          height={groupHeight}
          rx={RADIUS}
          fill={app.surface}
          stroke={app.line}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {board.arrows.map(({ id, from, to, kind }) => {
        const [start, end] = [cards.get(from), cards.get(to)]
        if (!start || !end) return null
        return (
          <line
            key={id}
            x1={start.x + CARD_WIDTH / 2}
            y1={start.y + CARD_HEIGHT}
            x2={end.x + CARD_WIDTH / 2}
            y2={end.y}
            stroke={app.line}
            strokeWidth={1.5}
            strokeDasharray={kind === 'related' ? '3 3' : undefined}
            vectorEffect="non-scaling-stroke"
          />
        )
      })}
      {board.cards.map(({ id, x, y, status }) => (
        <rect
          key={id}
          x={x}
          y={y}
          width={CARD_WIDTH}
          height={CARD_HEIGHT}
          rx={RADIUS}
          fill={app.status[status]}
        />
      ))}
    </svg>
  )
}
