import Box from '@mui/material/Box'
import { useConnection, ViewportPortal } from '@xyflow/react'
import { newCardFrom } from '../newCardFrom'
import { cardAt, useStore } from '../store'
import { CARD_HEIGHT, CARD_WIDTH, FONT_SIZES, RADIUS } from '../styles/styleConsts'

/** Shown while dragging an arrow over empty canvas, where letting go makes a card. */
export default function NewCardOutline() {
  const connection = useConnection()
  const nodes = useStore((state) => state.nodes)
  if (!connection.inProgress || connection.toNode || cardAt(nodes, connection.to)) return null
  const position = newCardFrom(connection)
  if (!position) return null

  return (
    <ViewportPortal>
      <Box
        sx={{
          position: 'absolute',
          transform: `translate(${position.x}px, ${position.y}px)`,
          width: CARD_WIDTH,
          height: CARD_HEIGHT,
          display: 'grid',
          placeItems: 'center',
          border: 2,
          borderStyle: 'dashed',
          borderColor: 'primary.main',
          borderRadius: `${RADIUS}px`,
          color: 'text.secondary',
          fontSize: FONT_SIZES.small,
          pointerEvents: 'none',
        }}
      >
        New card
      </Box>
    </ViewportPortal>
  )
}
