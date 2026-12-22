import {
  type Edge,
  type EdgeChangeset,
  MarkerType,
  type Node,
  type NodeChangeset,
} from '@xyflow/react'
import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import {
  type Arrow,
  type ArrowKind,
  type Board,
  type BoardCard,
  type BoardGroup,
  type BoardText,
  type CardData,
  type CheckResult,
  EMPTY_CARD,
  type Suggestion,
} from '@/shared/board'
import type { Show } from './filter'
import { CARD_HEIGHT, CARD_WIDTH, GRID_GAP } from './styles/styleConsts'

export type CardNode = Node<CardData, 'card'>
export type TextNode = Node<Pick<BoardText, 'text' | 'size'>, 'text'>
export type GroupNode = Node<Pick<BoardGroup, 'title'>, 'cardGroup'>
export type BoardNode = CardNode | TextNode | GroupNode
type Point = { x: number; y: number }

export const isCard = (node: BoardNode): node is CardNode => node.type === 'card'
const isText = (node: BoardNode): node is TextNode => node.type === 'text'
const isGroup = (node: BoardNode): node is GroupNode => node.type === 'cardGroup'

type Snapshot = {
  nodes: BoardNode[]
  edges: Edge[]
  suggestions: Suggestion[]
  /** Unique per edit and restored by undo, so undoing back to the saved board counts as saved. */
  revision: number
}

type Check = { isRunning: boolean; error: string | null; problems: CheckResult['problems'] }
const NO_CHECK: Check = { isRunning: false, error: null, problems: [] }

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
  /** What moves along with the groups being dragged. */
  carried: Set<string>
  check: Check
  query: string
  show: Show
  screen: 'setup' | 'home' | 'board'
  hasFinishedSetup: boolean
  hasSaveFailed: boolean
  onNodesChange: (changes: NodeChangeset<BoardNode>) => void
  onEdgesChange: (changes: EdgeChangeset) => void
  /** `after` and `before` name a card to connect the new one to. */
  addCard: (position: Point, options?: { title?: string; after?: string; before?: string }) => void
  updateCard: (id: string, data: Partial<CardNode['data']>, stepKey?: string) => void
  addText: (position: Point, size: BoardText['size']) => void
  updateText: (id: string, text: string) => void
  /** Frames the selection, or an empty area at `position` when nothing is selected. */
  addGroup: (position: Point) => void
  updateGroup: (id: string, title: string) => void
  addArrow: (from: string, to: string) => void
  setArrowKind: (id: string, kind: ArrowKind) => void
  /** `isFirst` when nobody has been through it before. */
  showSetup: (isFirst: boolean) => void
  finishSetup: () => void
  setCheck: (check: Check) => void
  /** Files what a check found, and notes which links it read. */
  addSuggestions: (result: CheckResult, checkedAt: string) => void
  /** Takes a suggestion off the list, first making its change when it was accepted. */
  settleSuggestion: (suggestion: Suggestion, isAccepted: boolean) => void
  setView: (view: Partial<Pick<State, 'query' | 'show'>>) => void
  /** Adds copies with new ids, moved by `offset`, and selects them. */
  insert: (items: Board, offset: Point) => void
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

/** Room above grouped cards for the group's name. */
const GROUP_HEADER = 64

const snapshot = ({ nodes, edges, suggestions, revision }: State): Snapshot => ({
  nodes,
  edges,
  suggestions,
  revision,
})

const commit = (
  state: State,
  change: Partial<Pick<Snapshot, 'nodes' | 'edges' | 'suggestions'>>,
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

const makeNode = ({ id, x, y, ...data }: BoardCard): CardNode => ({
  id,
  type: 'card',
  position: { x, y },
  data,
})

const makeText = ({ id, x, y, ...data }: BoardText): TextNode => ({
  id,
  type: 'text',
  position: { x, y },
  data,
})

const makeGroup = ({ id, x, y, width, height, title }: BoardGroup): GroupNode => ({
  id,
  type: 'cardGroup',
  position: { x, y },
  width,
  height,
  // Behind lines and cards, even with the 1000 React Flow adds to whatever is selected.
  zIndex: -1001,
  data: { title },
})

const makeNodes = ({ cards, texts, groups }: Board): BoardNode[] => [
  ...groups.map(makeGroup),
  ...cards.map(makeNode),
  ...texts.map(makeText),
]

const makeEdge = ({ id, from, to, kind }: Arrow): Edge => ({
  id,
  source: from,
  target: to,
  ...(kind === 'related'
    ? { type: 'related' }
    : { markerEnd: { type: MarkerType.ArrowClosed, width: 20, height: 20 } }),
})

const newArrow = (from: string, to: string): Edge =>
  makeEdge({ id: crypto.randomUUID(), from, to, kind: 'before' })

const boxOf = ({ position, width, height, measured }: BoardNode) => ({
  left: position.x,
  top: position.y,
  right: position.x + (width ?? measured?.width ?? CARD_WIDTH),
  bottom: position.y + (height ?? measured?.height ?? CARD_HEIGHT),
})

/** Everything that sits wholly inside any of these groups. */
const inside = (nodes: BoardNode[], groupIds: Set<string>): Set<string> => {
  const frames = nodes.filter(({ id }) => groupIds.has(id)).map(boxOf)
  const isInside = (node: BoardNode) => {
    const box = boxOf(node)
    return frames.some(
      ({ left, top, right, bottom }) =>
        box.left >= left && box.top >= top && box.right <= right && box.bottom <= bottom,
    )
  }
  return new Set(
    nodes.filter((node) => !groupIds.has(node.id) && isInside(node)).map(({ id }) => id),
  )
}

const changeFrom = (card: CardData, suggestion: Suggestion): Partial<CardData> => {
  if (suggestion.kind === 'status') return { status: suggestion.status }
  if (suggestion.kind === 'note') {
    return { notes: [card.notes, suggestion.text].filter(Boolean).join('\n\n') }
  }
  const { askId } = suggestion
  return { asks: card.asks.map((ask) => (ask.id === askId ? { ...ask, hasReplied: true } : ask)) }
}

const wouldChange = (card: CardData, suggestion: Suggestion): boolean => {
  if (suggestion.kind === 'status') return card.status !== suggestion.status
  if (suggestion.kind === 'note') return true
  return card.asks.some(({ id, hasReplied }) => id === suggestion.askId && !hasReplied)
}

/** Two suggestions about the same thing: only the newer one is worth keeping. */
const subjectOf = (suggestion: Suggestion): string => {
  const { id, kind, cardId } = suggestion
  if (kind === 'note') return id
  return [kind, cardId, kind === 'replied' && suggestion.askId].join()
}

const withSelection = <T extends { selected?: boolean }>(items: T[], selected: boolean): T[] =>
  items.map((item) => (Boolean(item.selected) === selected ? item : { ...item, selected }))

export const useStore = create<State>()(
  devtools(
    (set) => ({
      nodes: [],
      edges: [],
      suggestions: [],
      revision: 0,
      savedRevision: 0,
      past: [],
      future: [],
      stepKey: null,
      loads: 0,
      editingId: null,
      carried: new Set(),
      check: NO_CHECK,
      query: '',
      show: 'all',
      screen: 'home',
      hasFinishedSetup: true,
      hasSaveFailed: false,
      onNodesChange: (changes) =>
        set((state) => {
          const moves = changes.getByType('position')
          const sizes = changes.getByType('dimensions')
          const isDragging = moves.some((move) => move.dragging)
          const isResizing = sizes.some((size) => size.resizing)
          const before = new Map(state.nodes.map((node) => [node.id, node.position]))
          let nodes = changes.applyTo(state.nodes)

          // Resizing from the top or left moves a group too, but not what is inside it.
          const isMovingGroups = moves.length > 0 && !isResizing
          let { carried } = state
          if (isMovingGroups) {
            const movedIds = new Set(moves.map(({ id }) => id))
            const groups = nodes.filter((node) => isGroup(node) && movedIds.has(node.id))
            // Kept from the first step of a drag, so a group does not sweep up cards on its way.
            if (state.stepKey !== 'drag') {
              carried = inside(state.nodes, new Set(groups.map(({ id }) => id)))
            }
            const [group] = groups
            const old = group && before.get(group.id)
            if (old) {
              const shift = { x: group.position.x - old.x, y: group.position.y - old.y }
              nodes = nodes.map((node) =>
                carried.has(node.id) && !movedIds.has(node.id)
                  ? {
                      ...node,
                      position: { x: node.position.x + shift.x, y: node.position.y + shift.y },
                    }
                  : node,
              )
            }
          }
          const hasMoved =
            isResizing ||
            nodes.some(({ id, position }) => {
              const old = before.get(id)
              return old && (old.x !== position.x || old.y !== position.y)
            })
          // Selecting and measuring arrive here too, but neither is an edit.
          const stepKey = isDragging ? 'drag' : isResizing ? 'resize' : null
          const next = hasMoved ? commit(state, { nodes }, stepKey) : { nodes }
          const isLastStep =
            (moves.length > 0 && !isDragging && state.stepKey === 'drag') ||
            sizes.some((size) => size.resizing === false)
          return isLastStep ? { ...next, past: state.past, stepKey: null } : { ...next, carried }
        }),
      onEdgesChange: (changes) => set((state) => ({ edges: changes.applyTo(state.edges) })),
      addCard: ({ x, y }, { title = '', after, before } = {}) =>
        set((state) => {
          const id = crypto.randomUUID()
          const node = { ...makeNode({ ...EMPTY_CARD, id, title, x, y }), selected: true }
          const edges = [...state.edges]
          if (after) edges.push(newArrow(after, id))
          if (before) edges.push(newArrow(id, before))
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
                node.id === id && isCard(node)
                  ? { ...node, data: { ...node.data, ...data } }
                  : node,
              ),
            },
            stepKey,
          ),
        ),
      addArrow: (from, to) =>
        set((state) => commit(state, { edges: [...state.edges, newArrow(from, to)] })),
      setArrowKind: (id, kind) =>
        set((state) =>
          commit(state, {
            edges: state.edges.map((edge) =>
              edge.id === id
                ? { ...makeEdge({ id, from: edge.source, to: edge.target, kind }), selected: true }
                : edge,
            ),
          }),
        ),
      addText: ({ x, y }, size) =>
        set((state) => {
          const id = crypto.randomUUID()
          const node = { ...makeText({ id, text: '', size, x, y }), selected: true }
          return {
            ...commit(state, { nodes: [...withSelection(state.nodes, false), node] }),
            editingId: id,
          }
        }),
      updateText: (id, text) =>
        set((state) =>
          commit(
            state,
            {
              nodes: state.nodes.map((node) =>
                node.id === id && isText(node) ? { ...node, data: { ...node.data, text } } : node,
              ),
            },
            `text:${id}`,
          ),
        ),
      addGroup: ({ x, y }) =>
        set((state) => {
          const boxes = state.nodes.filter((node) => node.selected).map(boxOf)
          const frame =
            boxes.length > 0
              ? {
                  x: Math.min(...boxes.map(({ left }) => left)) - GRID_GAP,
                  y: Math.min(...boxes.map(({ top }) => top)) - GROUP_HEADER,
                  right: Math.max(...boxes.map(({ right }) => right)) + GRID_GAP,
                  bottom: Math.max(...boxes.map(({ bottom }) => bottom)) + GRID_GAP,
                }
              : { x, y, right: x + CARD_WIDTH * 2, bottom: y + CARD_WIDTH }
          const id = crypto.randomUUID()
          const group = {
            ...makeGroup({
              id,
              title: '',
              x: frame.x,
              y: frame.y,
              width: frame.right - frame.x,
              height: frame.bottom - frame.y,
            }),
            selected: true,
          }
          return {
            // First, so it is drawn under groups it does not contain.
            ...commit(state, { nodes: [group, ...withSelection(state.nodes, false)] }),
            editingId: id,
          }
        }),
      updateGroup: (id, title) =>
        set((state) =>
          commit(
            state,
            {
              nodes: state.nodes.map((node) =>
                node.id === id && isGroup(node) ? { ...node, data: { title } } : node,
              ),
            },
            `group:${id}`,
          ),
        ),
      showSetup: (isFirst) => set({ screen: 'setup', hasFinishedSetup: !isFirst }),
      finishSetup: () => set({ screen: 'home', hasFinishedSetup: true }),
      setCheck: (check) => set({ check }),
      addSuggestions: ({ suggestions, checkedIds }, checkedAt) =>
        set((state) => {
          const checked = new Set(checkedIds)
          const stamp = <T extends { id: string }>(item: T): T =>
            checked.has(item.id) ? { ...item, checkedAt } : item
          const nodes = state.nodes.map((node) =>
            isCard(node)
              ? {
                  ...node,
                  data: {
                    ...node.data,
                    links: node.data.links.map(stamp),
                    asks: node.data.asks.map(stamp),
                  },
                }
              : node,
          )
          const cards = new Map(nodes.filter(isCard).map(({ id, data }) => [id, data]))
          const fresh = suggestions.filter((suggestion) => {
            const card = cards.get(suggestion.cardId)
            return card !== undefined && wouldChange(card, suggestion)
          })
          const replaced = new Set(fresh.map(subjectOf))
          const kept = state.suggestions.filter((old) => !replaced.has(subjectOf(old)))
          return commit(state, { nodes, suggestions: [...kept, ...fresh] })
        }),
      settleSuggestion: (suggestion, isAccepted) =>
        set((state) =>
          commit(state, {
            suggestions: state.suggestions.filter(({ id }) => id !== suggestion.id),
            nodes: isAccepted
              ? state.nodes.map((node) =>
                  node.id === suggestion.cardId && isCard(node)
                    ? { ...node, data: { ...node.data, ...changeFrom(node.data, suggestion) } }
                    : node,
                )
              : state.nodes,
          }),
        ),
      setView: (view) => set(view),
      insert: (items, offset) =>
        set((state) => {
          const originals = makeNodes(items)
          const ids = new Map(originals.map(({ id }) => [id, crypto.randomUUID() as string]))
          const newNodes = originals.map((node) => ({
            ...node,
            id: ids.get(node.id) as string,
            position: { x: node.position.x + offset.x, y: node.position.y + offset.y },
          }))
          const newEdges = items.arrows.flatMap(({ from, to, kind }) => {
            const [newFrom, newTo] = [ids.get(from), ids.get(to)]
            return newFrom && newTo
              ? [makeEdge({ id: crypto.randomUUID(), from: newFrom, to: newTo, kind })]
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
          const suggestions = state.suggestions.filter(({ cardId }) => kept.has(cardId))
          return isUnchanged ? state : commit(state, { nodes, edges, suggestions })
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
          nodes: board ? makeNodes(board) : [],
          edges: board?.arrows.map(makeEdge) ?? [],
          suggestions: board?.suggestions ?? [],
          check: NO_CHECK,
          revision,
          savedRevision: revision,
          past: [],
          future: [],
          stepKey: null,
          loads: state.loads + 1,
          editingId: null,
          carried: new Set(),
          query: '',
          show: 'all',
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

export const toBoard = ({
  nodes,
  edges,
  suggestions,
}: Pick<State, 'nodes' | 'edges' | 'suggestions'>): Board => ({
  suggestions,
  version: 1,
  cards: nodes.filter(isCard).map(({ id, data, position }) => ({ id, ...data, ...position })),
  arrows: edges.map(({ id, source, target, type }) => ({
    id,
    from: source,
    to: target,
    kind: type === 'related' ? 'related' : 'before',
  })),
  texts: nodes.filter(isText).map(({ id, data, position }) => ({ id, ...data, ...position })),
  groups: nodes.filter(isGroup).map((node) => {
    const { left, top, right, bottom } = boxOf(node)
    const [width, height] = [right - left, bottom - top]
    return { id: node.id, title: node.data.title, x: left, y: top, width, height }
  }),
})

/** What is selected, what sits in selected groups, and the arrows running between them. */
export const selection = ({ nodes, edges }: State): Board => {
  const selected = nodes.filter((node) => node.selected)
  const groupIds = new Set(selected.filter(isGroup).map(({ id }) => id))
  const ids = new Set([...selected.map(({ id }) => id), ...inside(nodes, groupIds)])
  const picked = nodes.filter(({ id }) => ids.has(id))
  return toBoard({
    nodes: picked,
    suggestions: [],
    edges: edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target)),
  })
}

export const hasItems = ({ cards, texts, groups }: Board): boolean =>
  cards.length + texts.length + groups.length > 0

/** The card under a point, if any. */
export const cardAt = (nodes: BoardNode[], { x, y }: Point): CardNode | undefined =>
  nodes.filter(isCard).findLast(({ position, measured }) => {
    const { width = CARD_WIDTH, height = CARD_HEIGHT } = measured ?? {}
    return x >= position.x && x <= position.x + width && y >= position.y && y <= position.y + height
  })

/** Arrows mean "happens before", so a duplicate says nothing and a loop is impossible. */
export const canConnect = (edges: Edge[], from: string, to: string): boolean => {
  const joins = ({ source, target }: Edge) =>
    (source === from && target === to) || (source === to && target === from)
  if (from === to || edges.some(joins)) return false
  const ordered = edges.filter((edge) => edge.type !== 'related')
  const seen = new Set<string>()
  const queue = [to]
  while (queue.length > 0) {
    const id = queue.pop() as string
    if (id === from) return false
    if (seen.has(id)) continue
    seen.add(id)
    for (const edge of ordered) if (edge.source === id) queue.push(edge.target)
  }
  return true
}
