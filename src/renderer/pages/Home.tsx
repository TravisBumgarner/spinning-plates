import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useCallback, useEffect, useState } from 'react'
import type { RecentBoard } from '@/shared/api'
import { runCommand } from '../commands'
import BoardTile from '../components/BoardTile'
import Connections from '../components/Connections'
import { TILE_WIDTH } from '../styles/styleConsts'

export default function Home() {
  const [recents, setRecents] = useState<RecentBoard[] | null>(null)

  const [isConnecting, setIsConnecting] = useState(false)

  const refresh = useCallback(async () => setRecents(await window.api.listRecents()), [])

  // Files can be moved or deleted in Finder while the app is in the background.
  useEffect(() => {
    const onFocus = () => void refresh()
    onFocus()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refresh])

  const forget = async (path: string) => {
    await window.api.forgetRecent(path)
    await refresh()
  }

  const trash = async (path: string) => {
    await window.api.moveToTrash(path)
    await refresh()
  }

  return (
    <Box component="main" sx={{ height: '100%', overflow: 'auto', p: 4 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 3 }}>
        <Typography variant="h1" sx={{ flexGrow: 1 }}>
          Your boards
        </Typography>
        <Button onClick={() => setIsConnecting(true)}>Connections</Button>
        <Button onClick={() => void runCommand('open')}>Open…</Button>
        <Button variant="contained" onClick={() => void runCommand('new')}>
          New board
        </Button>
      </Stack>
      {isConnecting && <Connections onClose={() => setIsConnecting(false)} />}
      {recents?.length === 0 && (
        <Typography color="textSecondary">Your boards will show up here.</Typography>
      )}
      <Box
        component="ul"
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(auto-fill, minmax(${TILE_WIDTH}px, 1fr))`,
          gap: 2,
          p: 0,
          m: 0,
          listStyle: 'none',
        }}
      >
        {recents?.map((recent) => (
          <BoardTile
            key={recent.path}
            recent={recent}
            onForget={() => void forget(recent.path)}
            onTrash={() => void trash(recent.path)}
          />
        ))}
      </Box>
    </Box>
  )
}
