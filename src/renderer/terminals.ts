import { create } from 'zustand'
import type { TerminalRequest } from '@/shared/connections'

export type Tab = { key: string; title: string; request: TerminalRequest }

type State = {
  tabs: Tab[]
  activeKey: string | null
  /** Bumped when a terminal's program ends, so a finished login can be noticed. */
  exits: number
  open: (request: TerminalRequest, title: string) => void
  activate: (key: string) => void
  close: (key: string) => void
  noteExit: () => void
}

const keyOf = (request: TerminalRequest): string =>
  request.kind === 'session' ? request.sessionId : request.app

/** Kept apart from the board, so terminals stay open while moving between boards. */
export const useTerminals = create<State>()((set) => ({
  tabs: [],
  activeKey: null,
  exits: 0,
  open: (request, title) =>
    set(({ tabs }) => {
      const key = keyOf(request)
      const isOpen = tabs.some((tab) => tab.key === key)
      return { activeKey: key, tabs: isOpen ? tabs : [...tabs, { key, title, request }] }
    }),
  activate: (activeKey) => set({ activeKey }),
  close: (key) =>
    set(({ tabs, activeKey }) => {
      const rest = tabs.filter((tab) => tab.key !== key)
      return { tabs: rest, activeKey: activeKey === key ? (rest.at(-1)?.key ?? null) : activeKey }
    }),
  noteExit: () => set(({ exits }) => ({ exits: exits + 1 })),
}))
