import { useReactFlow } from '@xyflow/react'
import { useEffect } from 'react'
import { boardSchema } from '@/shared/board'
import { isTyping } from '../focus'
import { findUrls, makeLinks } from '../links'
import { log } from '../log'
import { selectedCards, useStore } from '../store'
import { CARD_WIDTH, GRID_GAP } from '../styles/styleConsts'

const CARDS_TYPE = 'application/x-spinning-plates'
const cardsSchema = boardSchema.pick({ cards: true, arrows: true })

const parseCards = (json: string) => {
  try {
    return cardsSchema.parse(JSON.parse(json))
  } catch (error) {
    log.error(error, { action: 'paste' })
    return null
  }
}

/** Cards travel as our own type, with their titles as plain text for other apps. */
export const useClipboard = (): void => {
  const { screenToFlowPosition } = useReactFlow()

  useEffect(() => {
    let pasteCount = 0

    const onCopy = (event: ClipboardEvent) => {
      const picked = selectedCards(useStore.getState())
      if (isTyping() || picked.cards.length === 0) return
      event.preventDefault()
      event.clipboardData?.setData(CARDS_TYPE, JSON.stringify(picked))
      event.clipboardData?.setData('text/plain', picked.cards.map(({ title }) => title).join('\n'))
      pasteCount = 0
      if (event.type === 'cut') useStore.getState().deleteSelected()
    }

    const onPaste = (event: ClipboardEvent) => {
      if (isTyping() || !event.clipboardData) return
      event.preventDefault()
      const { nodes, insert, addCard, updateCard } = useStore.getState()
      const topLeft = screenToFlowPosition({ x: 0, y: 0 })
      const bottomRight = screenToFlowPosition({ x: window.innerWidth, y: window.innerHeight })
      const center = { x: (topLeft.x + bottomRight.x) / 2, y: (topLeft.y + bottomRight.y) / 2 }

      const json = event.clipboardData.getData(CARDS_TYPE)
      if (!json) {
        const text = event.clipboardData.getData('text/plain').trim()
        const picked = nodes.filter((node) => node.selected)
        const urls = findUrls(text)
        if (picked.length === 1 && urls.length === 1 && urls[0] === text) {
          const [{ id, data }] = picked
          updateCard(id, { links: [...data.links, ...makeLinks(urls)] })
          return
        }
        if (text) addCard({ x: center.x - CARD_WIDTH / 2, y: center.y }, { title: text })
        return
      }

      const pasted = parseCards(json)
      if (!pasted || pasted.cards.length === 0) return
      pasteCount += 1
      const step = pasteCount * GRID_GAP
      const isInView = pasted.cards.some(
        ({ x, y }) =>
          x > topLeft.x - CARD_WIDTH && x < bottomRight.x && y > topLeft.y && y < bottomRight.y,
      )
      const left = Math.min(...pasted.cards.map(({ x }) => x))
      const right = Math.max(...pasted.cards.map(({ x }) => x)) + CARD_WIDTH
      const top = Math.min(...pasted.cards.map(({ y }) => y))
      const bottom = Math.max(...pasted.cards.map(({ y }) => y))
      insert(
        pasted,
        isInView
          ? { x: step, y: step }
          : { x: center.x - (left + right) / 2 + step, y: center.y - (top + bottom) / 2 + step },
      )
    }

    document.addEventListener('copy', onCopy)
    document.addEventListener('cut', onCopy)
    document.addEventListener('paste', onPaste)
    return () => {
      document.removeEventListener('copy', onCopy)
      document.removeEventListener('cut', onCopy)
      document.removeEventListener('paste', onPaste)
    }
  }, [screenToFlowPosition])
}
