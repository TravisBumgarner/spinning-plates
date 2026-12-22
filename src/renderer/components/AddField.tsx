import TextField from '@mui/material/TextField'
import { type ClipboardEvent, type SubmitEvent, useState } from 'react'

type Props = {
  label: string
  placeholder: string
  /** Shown when `onAdd` turns the text down. */
  problem: string
  /** Returns whether there was anything in the text to add. */
  onAdd: (text: string) => boolean
}

/** Adds as soon as something usable is pasted, or on Enter. */
export default function AddField({ label, placeholder, problem, onAdd }: Props) {
  const [text, setText] = useState('')
  const [hasProblem, setHasProblem] = useState(false)

  const onPaste = (event: ClipboardEvent) => {
    if (text || !onAdd(event.clipboardData.getData('text/plain'))) return
    event.preventDefault()
    setHasProblem(false)
  }
  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault()
    if (!text.trim()) return
    const isAdded = onAdd(text)
    setHasProblem(!isAdded)
    if (isAdded) setText('')
  }

  return (
    <form onSubmit={onSubmit}>
      <TextField
        fullWidth
        size="small"
        placeholder={placeholder}
        value={text}
        error={hasProblem}
        helperText={hasProblem ? problem : undefined}
        slotProps={{ htmlInput: { 'aria-label': label } }}
        onPaste={onPaste}
        onChange={(event) => {
          setText(event.target.value)
          setHasProblem(false)
        }}
      />
    </form>
  )
}
