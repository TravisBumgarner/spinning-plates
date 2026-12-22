export const FONT_FAMILY = 'system-ui, sans-serif'
export const TERMINAL_FONT = 'Menlo, monospace'
export const FONT_SIZES = { small: 13, body: 15, heading: 20, boardHeading: 32 } as const

/** Pixels. */
export const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const
export const RADIUS = 6

export const CARD_WIDTH = 240
/** With a one-line title; longer titles grow the card. */
export const CARD_HEIGHT = 76
export const STRIPE_WIDTH = 10
export const TEXT_WIDTH = { heading: 800, note: 360 } as const
export const FINDER_WIDTH = { search: 180, show: 150 } as const
export const SETUP_WIDTH = 560
export const TERMINAL_WIDTH = 'min(640px, 45%)'
export const DETAILS_WIDTH = 320
/** Fits the whole board between the toolbars. */
export const FIT_BOARD = {
  maxZoom: 1,
  padding: { top: '90px', bottom: '80px', x: '40px' },
} as const
export const GRID_GAP = 24
export const TILE_WIDTH = 240
