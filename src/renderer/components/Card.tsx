import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import { styled } from '@mui/material/styles'
import { Handle, type NodeProps, Position } from '@xyflow/react'
import { STATUSES, type Status } from '@/shared/board'
import { type CardNode, useStore } from '../store'
import { CARD_WIDTH, FONT_SIZES, RADIUS, SPACING, STRIPE_WIDTH } from '../styles/styleConsts'
import CardTitle from './CardTitle'

const Root = styled('div', { shouldForwardProp: (prop) => prop !== 'status' })<{ status: Status }>(
  ({ theme, status }) => ({
    // React Flow hides a new card while measuring it, and a hidden title cannot take focus.
    visibility: 'visible',
    width: CARD_WIDTH,
    padding: SPACING.md,
    color: theme.app.text,
    background: theme.app.statusFill[status],
    borderRadius: RADIUS,
    borderLeft: `${STRIPE_WIDTH}px solid ${theme.app.status[status]}`,
    boxShadow: theme.shadows[2],
    '&[data-selected="true"], &:focus-within': {
      outline: `2px solid ${theme.app.focus}`,
      outlineOffset: 2,
    },
    '.react-flow__handle': { width: 12, height: 12, borderWidth: 2 },
  }),
)

const StatusSelect = styled(Select<Status>)(({ theme, value }) => ({
  marginTop: SPACING.sm,
  color: theme.app.status[value as Status],
  fontSize: FONT_SIZES.small,
  fontWeight: 600,
  '.MuiSelect-select': { paddingTop: 0, paddingBottom: 0 },
  '.MuiSelect-icon': { color: 'inherit' },
}))

export default function Card({ id, data, selected }: NodeProps<CardNode>) {
  const updateCard = useStore((state) => state.updateCard)

  return (
    <Root status={data.status} data-selected={selected}>
      <Handle type="target" position={Position.Top} />
      <CardTitle id={id} />
      {/* `nokey` stops Backspace in the status menu from deleting the card. */}
      <StatusSelect
        className="nodrag nokey"
        variant="standard"
        disableUnderline
        value={data.status}
        onChange={(event) => updateCard(id, { status: event.target.value as Status })}
        SelectDisplayProps={{ 'aria-label': 'Status' }}
        MenuProps={{ className: 'nokey' }}
      >
        {STATUSES.map((status) => (
          <MenuItem key={status} value={status} dense>
            {status}
          </MenuItem>
        ))}
      </StatusSelect>
      <Handle type="source" position={Position.Bottom} />
    </Root>
  )
}
