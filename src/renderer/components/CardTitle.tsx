import { styled } from '@mui/material/styles'
import { useEffect, useRef } from 'react'
import { useStore } from '../store'
import { FONT_SIZES } from '../styles/styleConsts'
import TextBox from './TextBox'

const Field = styled(TextBox)({
  display: 'block',
  width: '100%',
  padding: 0,
  border: 0,
  outline: 0,
  background: 'none',
  fontSize: FONT_SIZES.body,
  fontWeight: 600,
  lineHeight: 1.35,
})

export default function CardTitle({ id, title }: { id: string; title: string }) {
  const updateCard = useStore((state) => state.updateCard)
  const setEditing = useStore((state) => state.setEditing)
  const isEditing = useStore((state) => state.editingId === id)
  const field = useRef<HTMLInputElement | HTMLTextAreaElement>(null)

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
      isMultiline
      label="Title"
      placeholder="What needs doing?"
      value={title}
      onChange={(next) => updateCard(id, { title: next }, `title:${id}`)}
    />
  )
}
