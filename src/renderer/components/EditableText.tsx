import { styled } from '@mui/material/styles'
import { useEffect, useRef } from 'react'
import { useStore } from '../store'
import TextBox from './TextBox'

const Field = styled(TextBox)({
  display: 'block',
  padding: 0,
  border: 0,
  outline: 0,
  background: 'none',
})

type Props = {
  /** The node this text belongs to, which can ask for focus through `setEditing`. */
  id: string
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  className?: string
}

/** Text typed straight onto the board. */
export default function EditableText({ id, className = '', ...rest }: Props) {
  const setEditing = useStore((state) => state.setEditing)
  const isEditing = useStore((state) => state.editingId === id)
  const field = useRef<HTMLInputElement | HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!isEditing) return
    field.current?.focus()
    field.current?.select()
    setEditing(null)
  }, [isEditing, setEditing])

  return <Field ref={field} className={`nodrag ${className}`} isMultiline {...rest} />
}
