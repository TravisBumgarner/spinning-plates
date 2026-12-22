import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useCallback, useEffect, useState } from 'react'
import type { AppId, Connection } from '@/shared/connections'
import { log } from '../log'
import { useTerminals } from '../terminals'

const APPS: Record<AppId, { name: string; use: string; setupUrl: string }> = {
  claude: {
    name: 'Claude Code',
    use: 'Needed for sessions, and to check for updates',
    setupUrl: 'https://claude.com/claude-code',
  },
  github: {
    name: 'GitHub',
    use: 'Reads linked pull requests',
    setupUrl: 'https://cli.github.com',
  },
  slack: {
    name: 'Slack',
    use: 'Reads linked messages and their replies',
    setupUrl: 'https://claude.ai/settings/connectors',
  },
  linear: {
    name: 'Linear',
    use: 'Reads linked issues and their comments',
    setupUrl: 'https://claude.ai/settings/connectors',
  },
  front: {
    name: 'Front',
    use: 'You can log in, but emails are not checked yet',
    setupUrl: 'https://claude.ai/settings/connectors',
  },
}

/** Goes through the apps the board can read, and logs in to the ones that need it. */
export default function Connections({ onClose }: { onClose: () => void }) {
  const [connections, setConnections] = useState<Connection[] | null>(null)
  const [hasFailed, setHasFailed] = useState(false)
  const exits = useTerminals((state) => state.exits)
  const openTerminal = useTerminals((state) => state.open)

  const refresh = useCallback(async () => {
    setConnections(null)
    setHasFailed(false)
    try {
      setConnections(await window.api.listConnections())
    } catch (error) {
      log.error(error, { action: 'listConnections' })
      setHasFailed(true)
    }
  }, [])

  // biome-ignore lint/correctness/useExhaustiveDependencies: a login that ended may have changed the answer
  useEffect(() => void refresh(), [refresh, exits])

  const logIn = (id: AppId) => {
    openTerminal({ kind: 'login', app: id }, `${APPS[id].name} login`)
    onClose()
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Connections</DialogTitle>
      <DialogContent>
        {hasFailed && <Alert severity="error">Couldn’t look up your connections</Alert>}
        {!connections && !hasFailed && (
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <CircularProgress size={20} />
            <Typography>Looking at each app. This takes about 10 seconds.</Typography>
          </Stack>
        )}
        <Stack spacing={2}>
          {connections?.map(({ id, state }) => (
            <Stack key={id} direction="row" spacing={2} sx={{ alignItems: 'center' }}>
              <Box sx={{ flexGrow: 1 }}>
                <Typography sx={{ fontWeight: 600 }}>{APPS[id].name}</Typography>
                <Typography variant="body2" color="textSecondary">
                  {APPS[id].use}
                </Typography>
              </Box>
              {state === 'connected' && <Typography>Connected</Typography>}
              {state === 'needs-login' && (
                <Button variant="contained" onClick={() => logIn(id)}>
                  Log in
                </Button>
              )}
              {state === 'missing' && (
                <Link href={APPS[id].setupUrl} target="_blank">
                  Set it up
                </Link>
              )}
            </Stack>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => void refresh()}>Check again</Button>
        <Button onClick={onClose}>Done</Button>
      </DialogActions>
    </Dialog>
  )
}
