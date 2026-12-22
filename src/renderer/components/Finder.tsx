import Search from '@mui/icons-material/Search'
import InputAdornment from '@mui/material/InputAdornment'
import ListSubheader from '@mui/material/ListSubheader'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useReactFlow } from '@xyflow/react'
import { type KeyboardEvent, useEffect, useRef } from 'react'
import { STATUSES } from '@/shared/board'
import type { Show } from '../filter'
import { isCard, useStore } from '../store'
import { FINDER_WIDTH, SPACING } from '../styles/styleConsts'

type Props = {
  /** Cards that fit the search and filter, or null when neither is on. */
  matches: string[] | null
}

/** Search and filter. Cards that do not match fade, so the arrows still make sense. */
export default function Finder({ matches }: Props) {
  const query = useStore((state) => state.query)
  const show = useStore((state) => state.show)
  const setView = useStore((state) => state.setView)
  const owners = useStore((state) =>
    [...new Set(state.nodes.filter(isCard).map(({ data }) => data.owner))]
      .filter(Boolean)
      .sort()
      .join('\n'),
  )
  const ownerNames = owners ? owners.split('\n') : []
  const { fitView } = useReactFlow()
  const field = useRef<HTMLInputElement>(null)
  const position = useRef(-1)

  useEffect(
    () =>
      window.api.onCommand((command) => {
        if (command !== 'find') return
        field.current?.focus()
        field.current?.select()
      }),
    [],
  )

  const goToNext = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || !matches?.length) return
    position.current =
      (position.current + (event.shiftKey ? -1 : 1) + matches.length) % matches.length
    void fitView({ nodes: [{ id: matches[position.current] }], maxZoom: 1, duration: 200 })
  }

  return (
    <Paper
      className="nokey"
      elevation={2}
      sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1 }}
    >
      <TextField
        inputRef={field}
        size="small"
        placeholder="Search"
        value={query}
        onChange={(event) => {
          position.current = -1
          setView({ query: event.target.value })
        }}
        onKeyDown={goToNext}
        slotProps={{
          htmlInput: { 'aria-label': 'Search cards' },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Search fontSize="small" />
              </InputAdornment>
            ),
          },
        }}
        sx={{ width: FINDER_WIDTH.search }}
      />
      <TextField
        select
        size="small"
        value={show}
        onChange={(event) => setView({ show: event.target.value as Show })}
        slotProps={{
          select: {
            SelectDisplayProps: { 'aria-label': 'Show' },
            MenuProps: { className: 'nokey' },
          },
        }}
        sx={{ width: FINDER_WIDTH.show }}
      >
        <MenuItem value="all">All cards</MenuItem>
        <MenuItem value="blocked">Blocked</MenuItem>
        <MenuItem value="mine">Mine</MenuItem>
        {ownerNames.length > 0 && <ListSubheader>Owner</ListSubheader>}
        {ownerNames.map((owner) => (
          <MenuItem key={owner} value={`owner:${owner}`}>
            {owner}
          </MenuItem>
        ))}
        <ListSubheader>Status</ListSubheader>
        {STATUSES.map((status) => (
          <MenuItem key={status} value={`status:${status}`}>
            {status}
          </MenuItem>
        ))}
      </TextField>
      {matches && (
        <Typography variant="body2" role="status" sx={{ px: SPACING.xs / 8, whiteSpace: 'nowrap' }}>
          {matches.length} found
        </Typography>
      )}
    </Paper>
  )
}
