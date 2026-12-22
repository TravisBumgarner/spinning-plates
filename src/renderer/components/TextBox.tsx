import { styled } from '@mui/material/styles'
import { type ChangeEvent, memo, type Ref, useCallback, useLayoutEffect, useRef } from 'react'
import { useStore } from '../store'

type Element = HTMLInputElement | HTMLTextAreaElement

type FieldProps = {
  label: string
  placeholder?: string
  className?: string
  /** Id of a <datalist> with suggestions. */
  suggestions?: string
  isMultiline?: boolean
}

type RawProps = FieldProps & {
  fieldRef: Ref<Element>
  onChange: (event: ChangeEvent<Element>) => void
  onBlur: () => void
}

const Input = styled('input')({ font: 'inherit', color: 'inherit' })
const TextArea = styled('textarea')({
  font: 'inherit',
  color: 'inherit',
  resize: 'none',
  fieldSizing: 'content',
})

/** Memoized, and never given the value: see TextBox. */
const RawField = memo(function RawField({
  label,
  isMultiline = false,
  suggestions,
  fieldRef,
  ...rest
}: RawProps) {
  if (isMultiline) {
    return (
      <TextArea {...rest} ref={fieldRef as Ref<HTMLTextAreaElement>} aria-label={label} rows={1} />
    )
  }
  return (
    <Input
      {...rest}
      ref={fieldRef as Ref<HTMLInputElement>}
      aria-label={label}
      list={suggestions}
    />
  )
})

type Props = FieldProps & {
  value: string
  onChange: (value: string) => void
  ref?: Ref<Element>
}

/**
 * A text field that keeps the browser's own undo. React rewrites a controlled field on
 * every keystroke, which makes that undo go one letter at a time, so the field owns its
 * text and is only written to when the board changes it.
 */
export default function TextBox({ value, onChange, ref, ...field }: Props) {
  const endStep = useStore((state) => state.endStep)
  const element = useRef<Element | null>(null)
  const latest = useRef(onChange)

  useLayoutEffect(() => {
    latest.current = onChange
  })
  // Only when the value changes: a card can render again before its new text reaches it, and
  // writing the old text back would clear the undo history.
  useLayoutEffect(() => {
    if (element.current && element.current.value !== value) element.current.value = value
  }, [value])

  const setElement = useCallback(
    (next: Element | null) => {
      element.current = next
      if (typeof ref === 'function') ref(next)
      else if (ref) ref.current = next
    },
    [ref],
  )
  const handleChange = useCallback(
    (event: ChangeEvent<Element>) => latest.current(event.target.value),
    [],
  )

  return <RawField {...field} fieldRef={setElement} onChange={handleChange} onBlur={endStep} />
}
