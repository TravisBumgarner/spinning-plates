import { styled } from '@mui/material/styles'
import { memo, useEffect, useLayoutEffect, useRef } from 'react'
import { useStore } from '../store'
import { FONT_SIZES } from '../styles/styleConsts'

const Field = styled('textarea')({
  display: 'block',
  width: '100%',
  padding: 0,
  border: 0,
  outline: 0,
  resize: 'none',
  background: 'none',
  color: 'inherit',
  fontFamily: 'inherit',
  fontSize: FONT_SIZES.body,
  fontWeight: 600,
  lineHeight: 1.35,
  fieldSizing: 'content',
})

/**
 * Not a controlled field: React rewrites those on every keystroke, which makes the
 * browser's own undo go one letter at a time. Memoized for the same reason.
 */
export default memo(function CardTitle({ id }: { id: string }) {
  const updateCard = useStore((state) => state.updateCard)
  const setEditing = useStore((state) => state.setEditing)
  const endStep = useStore((state) => state.endStep)
  const isEditing = useStore((state) => state.editingId === id)
  const field = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const sync = () => {
      const card = useStore.getState().nodes.find((node) => node.id === id)
      if (card && field.current && field.current.value !== card.data.title) {
        field.current.value = card.data.title
      }
    }
    sync()
    return useStore.subscribe(sync)
  }, [id])

  useEffect(() => {
    if (!isEditing) return
    field.current?.focus()
    field.current?.select()
    setEditing(null)
  }, [isEditing, setEditing])

  return (
    <Field
      ref={field}
      className="nodrag"
      rows={1}
      placeholder="What needs doing?"
      aria-label="Title"
      onChange={(event) => updateCard(id, { title: event.target.value }, `title:${id}`)}
      onBlur={endStep}
    />
  )
})
