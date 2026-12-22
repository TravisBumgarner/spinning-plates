import { styled } from '@mui/material/styles'
import { useStore } from '../store'
import { FONT_SIZES } from '../styles/styleConsts'
import EditableText from './EditableText'

const Field = styled(EditableText)({
  width: '100%',
  fontSize: FONT_SIZES.body,
  fontWeight: 600,
  lineHeight: 1.35,
})

export default function CardTitle({ id, title }: { id: string; title: string }) {
  const updateCard = useStore((state) => state.updateCard)
  return (
    <Field
      id={id}
      label="Title"
      placeholder="What needs doing?"
      value={title}
      onChange={(next) => updateCard(id, { title: next }, `title:${id}`)}
    />
  )
}
