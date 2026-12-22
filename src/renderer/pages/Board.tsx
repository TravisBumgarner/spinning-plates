import HomeOutlined from '@mui/icons-material/HomeOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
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
import { type MouseEvent, useEffect, useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { findBlockers } from '../blocked'
import { BoardContext } from '../boardContext'
import { canvasBounds } from '../canvasBounds'
import { runCommand } from '../commands'
import ArrowMenu from '../components/ArrowMenu'
import BoardText from '../components/BoardText'
import Card from '../components/Card'
import CardDetails from '../components/CardDetails'
import CardGroup from '../components/CardGroup'
import Finder from '../components/Finder'
import NewCardOutline from '../components/NewCardOutline'
import RelatedLine from '../components/RelatedLine'
import { isMatch } from '../filter'
import { useClipboard } from '../hooks/useClipboard'
import { useShortcuts } from '../hooks/useShortcuts'
import { newCardFrom } from '../newCardFrom'
import { canConnect, cardAt, isCard, useStore } from '../store'
import { CARD_WIDTH, DETAILS_WIDTH, GRID_GAP, SPACING } from '../styles/styleConsts'

const nodeTypes = { card: Card, text: BoardText, cardGroup: CardGroup }
const edgeTypes = { related: RelatedLine }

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
  const query = useStore((state) => state.query)
  const show = useStore((state) => state.show)
  const addText = useStore((state) => state.addText)
  const addGroup = useStore((state) => state.addGroup)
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
    const covered = right - (canvasBounds().right - DETAILS_WIDTH - SPACING.md * 2)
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

  const middle = () => {
    const { left, top, width, height } = canvasBounds()
    return screenToFlowPosition({ x: left + width / 2 - CARD_WIDTH / 2, y: top + height / 2 })
  }

  const blockers = useMemo(() => findBlockers(nodes, edges), [nodes, edges])
  const matches = useMemo(() => {
    if (!query.trim() && show === 'all') return null
    return nodes
      .filter(isCard)
      .filter(({ id, data }) => isMatch(data, blockers.has(id), { query: query.trim(), show }))
      .map(({ id }) => id)
  }, [nodes, blockers, query, show])
  // Compared as text, so typing and dragging do not redraw every card.
  const blockedIds = [...blockers.keys()].join()
  const matchIds = matches?.join() ?? null
  const context = useMemo(
    () => ({
      blocked: new Set(blockedIds.split(',')),
      matches: matchIds === null ? null : new Set(matchIds.split(',')),
    }),
    [blockedIds, matchIds],
  )

  const picked = nodes.filter((node) => node.selected)
  const pickedEdges = edges.filter((edge) => edge.selected)
  const pickedCard = picked.length === 1 && isCard(picked[0]) ? picked[0] : null

  return (
    <BoardContext value={context}>
      <Box sx={{ position: 'relative', height: '100%' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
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
            <Panel position="bottom-right">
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
          <Panel position="top-center">
            <Finder matches={matches} />
          </Panel>
          <Panel position="bottom-center">
            {picked.length === 0 && pickedEdges.length === 1 ? (
              <ArrowMenu edge={pickedEdges[0]} />
            ) : (
              <Paper elevation={2} sx={{ p: 0.5 }}>
                <Button onClick={() => addVisibleCard(middle())}>Card</Button>
                <Button onClick={() => addText(middle(), 'heading')}>Heading</Button>
                <Button onClick={() => addText(middle(), 'note')}>Note</Button>
                <Button onClick={() => addGroup(middle())}>Group</Button>
              </Paper>
            )}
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
        {pickedCard && (
          <CardDetails
            key={pickedCard.id}
            card={pickedCard}
            blockers={blockers.get(pickedCard.id) ?? []}
          />
        )}
      </Box>
    </BoardContext>
  )
}
