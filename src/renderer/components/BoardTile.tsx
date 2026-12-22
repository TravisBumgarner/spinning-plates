import MoreVert from '@mui/icons-material/MoreVert'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { type MouseEvent, useState } from 'react'
import type { RecentBoard } from '@/shared/api'
import { runCommand } from '../commands'
import { formatEdited } from '../formatEdited'
import BoardPreview from './BoardPreview'

const PREVIEW_HEIGHT = 140

const describe = ({ board, modifiedAt }: RecentBoard): string => {
  if (modifiedAt === null) return 'File not found'
  if (!board) return 'Can’t be read'
  return `Edited ${formatEdited(modifiedAt)}`
}

type Props = { recent: RecentBoard; onForget: () => void; onTrash: () => void }

export default function BoardTile({ recent, onForget, onTrash }: Props) {
  const [menuAt, setMenuAt] = useState<{ left: number; top: number } | null>(null)
  const openMenu = (event: MouseEvent) => {
    event.preventDefault()
    // A keyboard press on the button reports no pointer position.
    const box = event.currentTarget.getBoundingClientRect()
    const isPointer = event.clientX > 0 || event.clientY > 0
    setMenuAt({
      left: isPointer ? event.clientX : box.left,
      top: isPointer ? event.clientY : box.bottom,
    })
  }
  const choose = (action: () => void) => () => {
    setMenuAt(null)
    action()
  }

  return (
    <Card component="li" sx={{ position: 'relative' }} onContextMenu={openMenu}>
      <CardActionArea
        disabled={!recent.board}
        title={recent.path}
        onClick={() => void runCommand('open', recent.path)}
      >
        <Box
          sx={{ height: PREVIEW_HEIGHT, bgcolor: 'background.default', m: 0.5, borderRadius: 1 }}
        >
          {recent.board && <BoardPreview board={recent.board} />}
        </Box>
        <Box sx={{ p: 1.5, pr: 6 }}>
          <Typography noWrap sx={{ fontWeight: 600 }}>
            {recent.name}
          </Typography>
          <Typography noWrap variant="body2" color={recent.board ? 'textSecondary' : 'error'}>
            {describe(recent)}
          </Typography>
          <Typography noWrap variant="body2" color="textSecondary">
            {recent.isDraft ? 'Draft' : recent.folder}
          </Typography>
        </Box>
      </CardActionArea>
      <IconButton
        aria-label={`Options for ${recent.name}`}
        aria-haspopup="menu"
        onClick={openMenu}
        sx={{ position: 'absolute', right: 4, bottom: 28 }}
      >
        <MoreVert />
      </IconButton>
      <Menu
        open={menuAt !== null}
        onClose={() => setMenuAt(null)}
        anchorReference="anchorPosition"
        anchorPosition={menuAt ?? undefined}
      >
        <MenuItem
          disabled={recent.modifiedAt === null}
          onClick={choose(() => void window.api.showInFinder(recent.path))}
        >
          Show in Finder
        </MenuItem>
        {/* Taking a draft off Home would leave no way to find it again. */}
        {!(recent.isDraft && recent.board) && (
          <MenuItem onClick={choose(onForget)}>Remove from Home</MenuItem>
        )}
        <MenuItem disabled={recent.modifiedAt === null} onClick={choose(onTrash)}>
          Move to Trash
        </MenuItem>
      </Menu>
    </Card>
  )
}
