import HomeOutlined from '@mui/icons-material/HomeOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import {
  Background,
  Controls,
  type OnConnectEnd,
  Panel,
  ReactFlow,
  useReactFlow,
  type XYPosition,
} from '@xyflow/react'
import { type MouseEvent, useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { runCommand } from '../commands'
import Card from '../components/Card'
import CardDetails from '../components/CardDetails'
import NewCardOutline from '../components/NewCardOutline'
import { useClipboard } from '../hooks/useClipboard'
import { useShortcuts } from '../hooks/useShortcuts'
import { newCardFrom } from '../newCardFrom'
import { canConnect, cardAt, useStore } from '../store'
import { CARD_WIDTH, DETAILS_WIDTH, GRID_GAP, SPACING } from '../styles/styleConsts'

const nodeTypes = { card: Card }

export default function Board() {
  const { nodes, edges, loads, onNodesChange, onEdgesChange, addCard, addArrow } = useStore(
    useShallow((state) => ({
      nodes: state.nodes,
      edges: state.edges,
      loads: state.loads,
      onNodesChange: state.onNodesChange,
      onEdgesChange: state.onEdgesChange,
      addCard: state.addCard,
      addArrow: state.addArrow,
    })),
  )
  const hasSaveFailed = useStore((state) => state.hasSaveFailed)
  const { screenToFlowPosition, flowToScreenPosition, getViewport, setViewport, fitView } =
    useReactFlow()

  useClipboard()
  useShortcuts()

  useEffect(() => {
    if (loads === 0) return
    const frame = requestAnimationFrame(() => void fitView({ maxZoom: 1 }))
    return () => cancelAnimationFrame(frame)
  }, [loads, fitView])

  const addVisibleCard = (position: XYPosition, options?: { after?: string; before?: string }) => {
    addCard(position, options)
    // The details panel opens for the new card and must not cover it.
    const { x: right } = flowToScreenPosition({ x: position.x + CARD_WIDTH, y: position.y })
    const covered = right - (window.innerWidth - DETAILS_WIDTH - SPACING.md * 2)
    if (covered <= 0) return
    const viewport = getViewport()
    void setViewport({ ...viewport, x: viewport.x - covered }, { duration: 150 })
  }

  const onConnectEnd: OnConnectEnd = (_event, connection) => {
    // On a circle, React Flow has already connected the cards or refused to.
    if (!connection.fromNode || connection.toNode) return
    const origin = connection.fromNode.id
    const isForward = connection.fromHandle.type === 'source'
    const target = cardAt(nodes, connection.to)
    if (target) {
      const [from, to] = isForward ? [origin, target.id] : [target.id, origin]
      if (canConnect(edges, from, to)) addArrow(from, to)
      return
    }
    const position = newCardFrom(connection)
    if (position) addVisibleCard(position, isForward ? { after: origin } : { before: origin })
  }

  const onDoubleClick = (event: MouseEvent) => {
    if (!(event.target as Element).classList.contains('react-flow__pane')) return
    addVisibleCard(screenToFlowPosition({ x: event.clientX, y: event.clientY }))
  }

  const picked = nodes.filter((node) => node.selected)

  return (
    <Box sx={{ position: 'relative', height: '100%' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnectEnd={onConnectEnd}
        onConnect={({ source, target }) => addArrow(source, target)}
        isValidConnection={({ source, target }) => canConnect(edges, source, target)}
        onDoubleClick={onDoubleClick}
        zoomOnDoubleClick={false}
        panOnScroll
        minZoom={0.1}
        // Ours deletes a card and its arrows as one undo step.
        deleteKeyCode={null}
        // Null makes arrowheads use the theme's line color.
        defaultMarkerColor={null}
      >
        <NewCardOutline />
        <Background gap={GRID_GAP} />
        <Controls showInteractive={false} />
        {hasSaveFailed && (
          <Panel position="top-center">
            <Alert
              severity="error"
              action={<Button onClick={() => void runCommand('save-as')}>Save As…</Button>}
            >
              Your latest changes aren’t saved
            </Alert>
          </Panel>
        )}
        <Panel position="top-left">
          <Button startIcon={<HomeOutlined />} onClick={() => void runCommand('home')}>
            Home
          </Button>
        </Panel>
        {nodes.length === 0 && (
          <Typography
            color="textSecondary"
            sx={{
              position: 'absolute',
              inset: '45% 0 auto',
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            Double-click anywhere to add a card
          </Typography>
        )}
      </ReactFlow>
      {picked.length === 1 && <CardDetails key={picked[0].id} card={picked[0]} />}
    </Box>
  )
}
