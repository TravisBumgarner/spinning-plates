import { useReactFlow } from '@xyflow/react'
import { useEffect } from 'react'
import { boardSchema } from '@/shared/board'
import { canvasBounds } from '../canvasBounds'
import { isTyping } from '../focus'
import { findUrls, makeLinks } from '../links'
import { log } from '../log'
import { hasItems, isCard, selection, useStore } from '../store'
import { CARD_WIDTH, GRID_GAP } from '../styles/styleConsts'

const CARDS_TYPE = 'application/x-spinning-plates'

const parseCards = (json: string) => {
  try {
    return boardSchema.parse(JSON.parse(json))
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
      const picked = selection(useStore.getState())
      if (isTyping() || !hasItems(picked)) return
      event.preventDefault()
      event.clipboardData?.setData(CARDS_TYPE, JSON.stringify(picked))
      const words = [
        ...picked.groups.map(({ title }) => title),
        ...picked.cards.map(({ title }) => title),
        ...picked.texts.map(({ text }) => text),
      ]
      event.clipboardData?.setData('text/plain', words.join('\n'))
      pasteCount = 0
      if (event.type === 'cut') useStore.getState().deleteSelected()
    }

    const onPaste = (event: ClipboardEvent) => {
      if (isTyping() || !event.clipboardData) return
      event.preventDefault()
      const { nodes, insert, addCard, updateCard } = useStore.getState()
      const bounds = canvasBounds()
      const topLeft = screenToFlowPosition({ x: bounds.left, y: bounds.top })
      const bottomRight = screenToFlowPosition({ x: bounds.right, y: bounds.bottom })
      const center = { x: (topLeft.x + bottomRight.x) / 2, y: (topLeft.y + bottomRight.y) / 2 }

      const json = event.clipboardData.getData(CARDS_TYPE)
      if (!json) {
        const text = event.clipboardData.getData('text/plain').trim()
        const picked = nodes.filter(isCard).filter((node) => node.selected)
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
      if (!pasted || !hasItems(pasted)) return
      pasteCount += 1
      const step = pasteCount * GRID_GAP
      const items = [...pasted.cards, ...pasted.texts, ...pasted.groups]
      const isInView = items.some(
        ({ x, y }) =>
          x > topLeft.x - CARD_WIDTH && x < bottomRight.x && y > topLeft.y && y < bottomRight.y,
      )
      const left = Math.min(...items.map(({ x }) => x))
      const right = Math.max(...items.map(({ x }) => x)) + CARD_WIDTH
      const top = Math.min(...items.map(({ y }) => y))
      const bottom = Math.max(...items.map(({ y }) => y))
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
