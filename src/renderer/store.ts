import {
  type Edge,
  type EdgeChangeset,
  MarkerType,
  type Node,
  type NodeChangeset,
} from '@xyflow/react'
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type { Board, Status } from '@/shared/board'
import { CARD_HEIGHT, CARD_WIDTH } from './styles/styleConsts'

export type CardNode = Node<{ title: string; status: Status }, 'card'>
type Cards = Pick<Board, 'cards' | 'arrows'>
type Point = { x: number; y: number }

type Snapshot = {
  nodes: CardNode[]
  edges: Edge[]
  /** Unique per edit and restored by undo, so undoing back to the saved board counts as saved. */
  revision: number
}

type State = Snapshot & {
  savedRevision: number
  past: Snapshot[]
  future: Snapshot[]
  /** Consecutive edits sharing a key, such as typing one title, undo as one step. */
  stepKey: string | null
  /** Bumped when a different board arrives, so the view can move to it. */
  loads: number
  /** The card whose title should take focus next. */
  editingId: string | null
  screen: 'home' | 'board'
  hasSaveFailed: boolean
  onNodesChange: (changes: NodeChangeset<CardNode>) => void
  onEdgesChange: (changes: EdgeChangeset) => void
  /** `after` and `before` name a card to connect the new one to. */
  addCard: (position: Point, options?: { title?: string; after?: string; before?: string }) => void
  updateCard: (id: string, data: Partial<CardNode['data']>, stepKey?: string) => void
  addArrow: (from: string, to: string) => void
  /** Adds copies with new ids, moved by `offset`, and selects them. */
  insert: (cards: Cards, offset: Point) => void
  deleteSelected: () => void
  selectAll: (selected: boolean) => void
  setEditing: (id: string | null) => void
  endStep: () => void
  undo: () => void
  redo: () => void
  /** Opens a board, or clears it away and shows the home screen. */
  load: (board: Board | null) => void
  markSaved: (revision: number) => void
  markSaveFailed: () => void
}

const HISTORY_LIMIT = 200

let lastRevision = 0

const snapshot = ({ nodes, edges, revision }: State): Snapshot => ({ nodes, edges, revision })

const commit = (
  state: State,
  change: Partial<Pick<Snapshot, 'nodes' | 'edges'>>,
  stepKey: string | null = null,
): Partial<State> => {
  const continuesStep = stepKey !== null && stepKey === state.stepKey
  lastRevision += 1
  return {
    ...change,
    revision: lastRevision,
    past: continuesStep ? state.past : [...state.past, snapshot(state)].slice(-HISTORY_LIMIT),
    future: [],
    stepKey,
  }
}

const makeNode = ({ id, title, status, x, y }: Board['cards'][number]): CardNode => ({
  id,
  type: 'card',
  position: { x, y },
  data: { title, status },
})

const makeEdge = ({ id, from, to }: Board['arrows'][number]): Edge => ({
  id,
  source: from,
  target: to,
  markerEnd: { type: MarkerType.ArrowClosed, width: 20, height: 20 },
})

const withSelection = <T extends { selected?: boolean }>(items: T[], selected: boolean): T[] =>
  items.map((item) => (Boolean(item.selected) === selected ? item : { ...item, selected }))

export const useStore = create<State>()(
  devtools(
    (set) => ({
      nodes: [],
      edges: [],
      revision: 0,
      savedRevision: 0,
      past: [],
      future: [],
      stepKey: null,
      loads: 0,
      editingId: null,
      screen: 'home',
      hasSaveFailed: false,
      onNodesChange: (changes) =>
        set((state) => {
          const nodes = changes.applyTo(state.nodes)
          const moves = changes.getByType('position')
          const before = new Map(state.nodes.map((node) => [node.id, node.position]))
          const hasMoved = nodes.some(({ id, position }) => {
            const old = before.get(id)
            return old && (old.x !== position.x || old.y !== position.y)
          })
          const isDragging = moves.some((move) => move.dragging)
          // Selecting and measuring arrive here too, but neither is an edit.
          const next = hasMoved ? commit(state, { nodes }, isDragging ? 'drag' : null) : { nodes }
          return moves.length > 0 && !isDragging && state.stepKey === 'drag'
            ? { ...next, past: state.past, stepKey: null }
            : next
        }),
      onEdgesChange: (changes) => set((state) => ({ edges: changes.applyTo(state.edges) })),
      addCard: ({ x, y }, { title = '', after, before } = {}) =>
        set((state) => {
          const id = crypto.randomUUID()
          const node = { ...makeNode({ id, title, status: 'To Do', x, y }), selected: true }
          const edges = [...state.edges]
          if (after) edges.push(makeEdge({ id: crypto.randomUUID(), from: after, to: id }))
          if (before) edges.push(makeEdge({ id: crypto.randomUUID(), from: id, to: before }))
          return {
            ...commit(state, { nodes: [...withSelection(state.nodes, false), node], edges }),
            editingId: title ? null : id,
          }
        }),
      updateCard: (id, data, stepKey) =>
        set((state) =>
          commit(
            state,
            {
              nodes: state.nodes.map((node) =>
                node.id === id ? { ...node, data: { ...node.data, ...data } } : node,
              ),
            },
            stepKey,
          ),
        ),
      addArrow: (from, to) =>
        set((state) =>
          commit(state, {
            edges: [...state.edges, makeEdge({ id: crypto.randomUUID(), from, to })],
          }),
        ),
      insert: ({ cards, arrows }, offset) =>
        set((state) => {
          const ids = new Map(cards.map(({ id }) => [id, crypto.randomUUID() as string]))
          const newNodes = cards.map((card) =>
            makeNode({
              ...card,
              id: ids.get(card.id) as string,
              x: card.x + offset.x,
              y: card.y + offset.y,
            }),
          )
          const newEdges = arrows.flatMap(({ from, to }) => {
            const [newFrom, newTo] = [ids.get(from), ids.get(to)]
            return newFrom && newTo
              ? [makeEdge({ id: crypto.randomUUID(), from: newFrom, to: newTo })]
              : []
          })
          return commit(state, {
            nodes: [...withSelection(state.nodes, false), ...withSelection(newNodes, true)],
            edges: [...withSelection(state.edges, false), ...newEdges],
          })
        }),
      deleteSelected: () =>
        set((state) => {
          const nodes = state.nodes.filter((node) => !node.selected)
          const kept = new Set(nodes.map((node) => node.id))
          const edges = state.edges.filter(
            (edge) => !edge.selected && kept.has(edge.source) && kept.has(edge.target),
          )
          const isUnchanged =
            nodes.length === state.nodes.length && edges.length === state.edges.length
          return isUnchanged ? state : commit(state, { nodes, edges })
        }),
      selectAll: (selected) =>
        set((state) => ({
          nodes: withSelection(state.nodes, selected),
          edges: withSelection(state.edges, selected),
        })),
      setEditing: (editingId) => set({ editingId }),
      endStep: () => set({ stepKey: null }),
      undo: () =>
        set((state) => {
          const previous = state.past.at(-1)
          if (!previous) return state
          return {
            ...previous,
            past: state.past.slice(0, -1),
            future: [snapshot(state), ...state.future],
            stepKey: null,
          }
        }),
      redo: () =>
        set((state) => {
          const [next, ...future] = state.future
          if (!next) return state
          return { ...next, past: [...state.past, snapshot(state)], future, stepKey: null }
        }),
      load: (board) => {
        lastRevision += 1
        const revision = lastRevision
        set((state) => ({
          nodes: board?.cards.map(makeNode) ?? [],
          edges: board?.arrows.map(makeEdge) ?? [],
          revision,
          savedRevision: revision,
          past: [],
          future: [],
          stepKey: null,
          loads: state.loads + 1,
          editingId: null,
          hasSaveFailed: false,
          screen: board ? 'board' : 'home',
        }))
      },
      markSaved: (revision) => set({ savedRevision: revision, hasSaveFailed: false }),
      markSaveFailed: () => set({ hasSaveFailed: true }),
    }),
    { name: 'board' },
  ),
)

export const isDirty = ({ revision, savedRevision }: State): boolean => revision !== savedRevision

export const toBoard = ({ nodes, edges }: Pick<State, 'nodes' | 'edges'>): Board => ({
  version: 1,
  cards: nodes.map(({ id, data, position }) => ({ id, ...data, x: position.x, y: position.y })),
  arrows: edges.map(({ id, source, target }) => ({ id, from: source, to: target })),
})

/** The selected cards and the arrows running between them. */
export const selectedCards = ({ nodes, edges }: State): Cards => {
  const picked = nodes.filter((node) => node.selected)
  const ids = new Set(picked.map((node) => node.id))
  return toBoard({
    nodes: picked,
    edges: edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target)),
  })
}

/** The card under a point, if any. */
export const cardAt = (nodes: CardNode[], { x, y }: Point): CardNode | undefined =>
  nodes.findLast(({ position, measured }) => {
    const { width = CARD_WIDTH, height = CARD_HEIGHT } = measured ?? {}
    return x >= position.x && x <= position.x + width && y >= position.y && y <= position.y + height
  })

/** Arrows mean "happens before", so a duplicate says nothing and a loop is impossible. */
export const canConnect = (edges: Edge[], from: string, to: string): boolean => {
  if (edges.some((edge) => edge.source === from && edge.target === to)) return false
  const seen = new Set<string>()
  const queue = [to]
  while (queue.length > 0) {
    const id = queue.pop() as string
    if (id === from) return false
    if (seen.has(id)) continue
    seen.add(id)
    for (const edge of edges) if (edge.source === id) queue.push(edge.target)
  }
  return true
}
