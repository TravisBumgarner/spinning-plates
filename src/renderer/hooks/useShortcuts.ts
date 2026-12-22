import { useReactFlow } from '@xyflow/react'
import { useEffect } from 'react'
import { isTyping } from '../focus'
import { useStore } from '../store'
import { FIT_BOARD } from '../styles/styleConsts'

/** Shortcuts with no modifier key live here, because a menu would steal them from text fields. */
export const useShortcuts = (): void => {
  const { fitView, zoomIn, zoomOut, zoomTo } = useReactFlow()

  useEffect(
    () =>
      window.api.onCommand((command) => {
        if (command === 'zoom-in') void zoomIn()
        if (command === 'zoom-out') void zoomOut()
        if (command === 'zoom-reset') void zoomTo(1)
        if (command === 'zoom-fit') void fitView(FIT_BOARD)
      }),
    [fitView, zoomIn, zoomOut, zoomTo],
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      // Programs in the terminal use Esc themselves.
      if (target.closest('.xterm')) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (isTyping()) {
        if (event.key === 'Escape') target.blur()
        return
      }
      // An open status menu, or the status itself, handles its own keys.
      if (target.closest('.nokey')) return

      const { nodes, deleteSelected, selectAll, setEditing } = useStore.getState()
      if (event.key === 'Backspace' || event.key === 'Delete') {
        deleteSelected()
      } else if (event.key === 'Escape') {
        selectAll(false)
      } else if (event.code === 'Digit1' && event.shiftKey) {
        void fitView(FIT_BOARD)
      } else if (event.key === 'Enter') {
        const picked = nodes.filter((node) => node.selected)
        if (picked.length !== 1) return
        setEditing(picked[0].id)
      } else {
        return
      }
      event.preventDefault()
      event.stopPropagation()
    }
    // Capturing, so Enter edits a selected card before React Flow uses it to select one.
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [fitView])
}
