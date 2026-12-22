import { styled } from '@mui/material/styles'
import { type NodeProps, NodeResizer } from '@xyflow/react'
import { type GroupNode, useStore } from '../store'
import { CARD_HEIGHT, CARD_WIDTH, FONT_SIZES, RADIUS, SPACING } from '../styles/styleConsts'
import EditableText from './EditableText'

const Root = styled('div')(({ theme }) => ({
  visibility: 'visible',
  boxSizing: 'border-box',
  width: '100%',
  height: '100%',
  padding: SPACING.md,
  color: theme.app.text,
  background: `color-mix(in srgb, ${theme.app.surface} 60%, transparent)`,
  border: `1px solid ${theme.app.line}`,
  borderRadius: RADIUS * 2,
}))

const Title = styled(EditableText)({
  minWidth: 100,
  maxWidth: '100%',
  fontSize: FONT_SIZES.heading,
  fontWeight: 600,
  lineHeight: 1.25,
})

/** A frame behind cards. Whatever sits inside moves with it. */
export default function CardGroup({ id, data, selected }: NodeProps<GroupNode>) {
  const updateGroup = useStore((state) => state.updateGroup)
  return (
    <>
      <NodeResizer isVisible={selected} minWidth={CARD_WIDTH} minHeight={CARD_HEIGHT * 2} />
      <Root>
        <Title
          id={id}
          label="Group name"
          placeholder="Group name"
          value={data.title}
          onChange={(title) => updateGroup(id, title)}
        />
      </Root>
    </>
  )
}
