import HomeOutlined from '@mui/icons-material/HomeOutlined'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import {
  Background,
  Controls,
  type OnConnectEnd,
  Panel,
  ReactFlow,
  useReactFlow,
} from '@xyflow/react'
import { type MouseEvent, useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { runCommand } from '../commands'
import Card from '../components/Card'
import NewCardOutline from '../components/NewCardOutline'
import { useClipboard } from '../hooks/useClipboard'
import { useShortcuts } from '../hooks/useShortcuts'
import { newCardFrom } from '../newCardFrom'
import { canConnect, cardAt, useStore } from '../store'
import { GRID_GAP } from '../styles/styleConsts'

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
  const { screenToFlowPosition, fitView } = useReactFlow()

  useClipboard()
  useShortcuts()

  useEffect(() => {
    if (loads === 0) return
    const frame = requestAnimationFrame(() => void fitView({ maxZoom: 1 }))
    return () => cancelAnimationFrame(frame)
  }, [loads, fitView])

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
    if (position) addCard(position, isForward ? { after: origin } : { before: origin })
  }

  const onDoubleClick = (event: MouseEvent) => {
    if (!(event.target as Element).classList.contains('react-flow__pane')) return
    addCard(screenToFlowPosition({ x: event.clientX, y: event.clientY }))
  }

  return (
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
  )
}
