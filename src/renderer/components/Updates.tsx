import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useReactFlow } from '@xyflow/react'
import { useState } from 'react'
import { type CardData, STATUSES, type Status, type Suggestion } from '@/shared/board'
import { isCard, useStore } from '../store'
import { DETAILS_WIDTH } from '../styles/styleConsts'

type ItemProps = { suggestion: Suggestion; card: CardData }

/** The proposed value can be changed right here before applying it. */
const UpdateItem = ({ suggestion, card }: ItemProps) => {
  const [draft, setDraft] = useState(suggestion)
  const settleSuggestion = useStore((state) => state.settleSuggestion)
  const { fitView } = useReactFlow()
  const ask = draft.kind === 'replied' && card.asks.find(({ id }) => id === draft.askId)

  return (
    <Stack component="li" spacing={1}>
      <Link
        component="button"
        color="textPrimary"
        onClick={() =>
          void fitView({ nodes: [{ id: suggestion.cardId }], maxZoom: 1, duration: 200 })
        }
        sx={{ fontWeight: 600, textAlign: 'left' }}
      >
        {card.title || 'Untitled card'}
      </Link>
      <Typography variant="body2">
        {draft.reason}{' '}
        <Link href={draft.url} target="_blank">
          Open
        </Link>
      </Typography>
      {ask && <Typography>Mark that {ask.person || 'they'} replied</Typography>}
      {draft.kind === 'status' && (
        <TextField
          select
          size="small"
          label={`Status, now ${card.status}`}
          value={draft.status}
          onChange={(event) => setDraft({ ...draft, status: event.target.value as Status })}
          slotProps={{ select: { MenuProps: { className: 'nokey' } } }}
        >
          {STATUSES.map((status) => (
            <MenuItem key={status} value={status}>
              {status}
            </MenuItem>
          ))}
        </TextField>
      )}
      {draft.kind === 'note' && (
        <TextField
          multiline
          size="small"
          label="Add to notes"
          value={draft.text}
          onChange={(event) => setDraft({ ...draft, text: event.target.value })}
        />
      )}
      <Stack direction="row" spacing={1}>
        <Button size="small" variant="contained" onClick={() => settleSuggestion(draft, true)}>
          Apply
        </Button>
        <Button size="small" onClick={() => settleSuggestion(draft, false)}>
          Dismiss
        </Button>
      </Stack>
    </Stack>
  )
}

export default function Updates({ onClose }: { onClose: () => void }) {
  const suggestions = useStore((state) => state.suggestions)
  const nodes = useStore((state) => state.nodes)
  const check = useStore((state) => state.check)
  const cards = new Map(nodes.filter(isCard).map(({ id, data }) => [id, data]))

  return (
    <Paper
      component="aside"
      aria-label="Updates"
      className="nokey nowheel"
      elevation={4}
      sx={{ width: DETAILS_WIDTH, maxHeight: '70vh', overflow: 'auto', p: 2 }}
    >
      <Stack spacing={2}>
        {check.error && <Alert severity="error">{check.error}</Alert>}
        {suggestions.length === 0 && !check.error && (
          <Typography>Nothing new to review.</Typography>
        )}
        <Stack component="ul" spacing={3} sx={{ listStyle: 'none', p: 0, m: 0 }}>
          {suggestions.map((suggestion) => {
            const card = cards.get(suggestion.cardId)
            return card && <UpdateItem key={suggestion.id} suggestion={suggestion} card={card} />
          })}
        </Stack>
        {check.problems.length > 0 && (
          <Alert severity="warning">
            Couldn’t check:
            {check.problems.map(({ name, reason }) => (
              <Typography key={name + reason} variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                {name}: {reason}
              </Typography>
            ))}
          </Alert>
        )}
        <Button onClick={onClose} sx={{ alignSelf: 'flex-start' }}>
          Close
        </Button>
      </Stack>
    </Paper>
  )
}
