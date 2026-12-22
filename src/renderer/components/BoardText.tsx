import { styled } from '@mui/material/styles'
import type { NodeProps } from '@xyflow/react'
import { type TextNode, useStore } from '../store'
import { FONT_SIZES, RADIUS, SPACING, TEXT_WIDTH } from '../styles/styleConsts'
import EditableText from './EditableText'

const Root = styled('div')(({ theme }) => ({
  visibility: 'visible',
  width: 'max-content',
  padding: SPACING.sm,
  color: theme.app.text,
  borderRadius: RADIUS,
  '&[data-selected="true"], &:focus-within': { outline: `2px solid ${theme.app.focus}` },
}))

const Heading = styled(EditableText)({
  minWidth: 120,
  maxWidth: TEXT_WIDTH.heading,
  fontSize: FONT_SIZES.boardHeading,
  fontWeight: 600,
  lineHeight: 1.25,
})

const Note = styled(EditableText)({
  minWidth: 120,
  maxWidth: TEXT_WIDTH.note,
  fontSize: FONT_SIZES.body,
  lineHeight: 1.45,
})

/** Words straight on the board: a heading, or a loose note. */
export default function BoardText({ id, data, selected }: NodeProps<TextNode>) {
  const updateText = useStore((state) => state.updateText)
  const isHeading = data.size === 'heading'
  const Field = isHeading ? Heading : Note
  return (
    <Root data-selected={selected}>
      <Field
        id={id}
        label={isHeading ? 'Heading' : 'Note'}
        placeholder={isHeading ? 'Heading' : 'Write a note'}
        value={data.text}
        onChange={(text) => updateText(id, text)}
      />
    </Root>
  )
}
