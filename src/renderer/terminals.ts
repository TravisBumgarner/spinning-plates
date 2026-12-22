import { create } from 'zustand'
import type { AppId, TerminalRequest } from '@/shared/connections'

export type Tab = { key: string; title: string; request: TerminalRequest }

type State = {
  tabs: Tab[]
  activeKey: string | null
  /** The login that ended last, as a new object each time so a repeat is noticed too. */
  endedLogin: { app: AppId } | null
  open: (request: TerminalRequest, title: string) => void
  activate: (key: string) => void
  close: (key: string) => void
  closeLogin: (app: AppId) => void
  noteExit: (request: TerminalRequest) => void
}

const without = (
  { tabs, activeKey }: State,
  isGone: (tab: Tab) => boolean,
): Pick<State, 'tabs' | 'activeKey'> => {
  const rest = tabs.filter((tab) => !isGone(tab))
  const isActiveLeft = rest.some(({ key }) => key === activeKey)
  return { tabs: rest, activeKey: isActiveLeft ? activeKey : (rest.at(-1)?.key ?? null) }
}

const isLoginFor =
  (app: AppId) =>
  ({ request }: Tab): boolean =>
    request.kind === 'login' && request.app === app

/** Kept apart from the board, so terminals stay open while moving between boards. */
export const useTerminals = create<State>()((set) => ({
  tabs: [],
  activeKey: null,
  endedLogin: null,
  open: (request, title) =>
    set((state) => {
      if (request.kind === 'login') {
        // Always a new terminal: the last one may have ended without logging in.
        const tab = { key: crypto.randomUUID(), title, request }
        const { tabs } = without(state, isLoginFor(request.app))
        return { activeKey: tab.key, tabs: [...tabs, tab] }
      }
      const key = request.sessionId
      const isOpen = state.tabs.some((tab) => tab.key === key)
      return {
        activeKey: key,
        tabs: isOpen ? state.tabs : [...state.tabs, { key, title, request }],
      }
    }),
  activate: (activeKey) => set({ activeKey }),
  close: (key) => set((state) => without(state, (tab) => tab.key === key)),
  closeLogin: (app) => set((state) => without(state, isLoginFor(app))),
  noteExit: (request) => {
    if (request.kind === 'login') set({ endedLogin: { app: request.app } })
  },
}))
