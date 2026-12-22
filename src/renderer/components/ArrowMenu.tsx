import Paper from '@mui/material/Paper'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import type { Edge } from '@xyflow/react'
import type { ArrowKind } from '@/shared/board'
import { canConnect, useStore } from '../store'

/** Shown for one selected arrow: does it mean "first", or only "related"? */
export default function ArrowMenu({ edge }: { edge: Edge }) {
  const edges = useStore((state) => state.edges)
  const setArrowKind = useStore((state) => state.setArrowKind)
  const others = edges.filter(({ id }) => id !== edge.id)
  return (
    <Paper className="nokey" elevation={4}>
      <ToggleButtonGroup
        exclusive
        size="small"
        color="primary"
        aria-label="What this line means"
        value={edge.type === 'related' ? 'related' : 'before'}
        onChange={(_event, kind: ArrowKind | null) => kind && setArrowKind(edge.id, kind)}
      >
        <ToggleButton value="before" disabled={!canConnect(others, edge.source, edge.target)}>
          Happens first
        </ToggleButton>
        <ToggleButton value="related">Just related</ToggleButton>
      </ToggleButtonGroup>
    </Paper>
  )
}
