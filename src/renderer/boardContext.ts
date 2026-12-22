import { createContext } from 'react'

type BoardView = {
  blocked: Set<string>
  /** Cards that fit the search and filter, or null when neither is on. */
  matches: Set<string> | null
}

/** What a card shows that depends on the rest of the board. */
export const BoardContext = createContext<BoardView>({ blocked: new Set(), matches: null })
