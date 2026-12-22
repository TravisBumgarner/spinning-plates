import CheckCircle from '@mui/icons-material/CheckCircle'
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUnchecked'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { APP_IDS, type AppId } from '@/shared/connections'
import { type AppState, useConnections } from '../hooks/useConnections'
import { useStore } from '../store'
import { SETUP_WIDTH } from '../styles/styleConsts'
import { useTerminals } from '../terminals'

const CONNECTORS_URL = 'https://claude.ai/settings/connectors'

type AppInfo = {
  name: string
  use: string
  /** How to get to the point where logging in is possible. */
  missing: string
  setupUrl: string
}

const APPS: Record<AppId, AppInfo> = {
  claude: {
    name: 'Claude Code',
    use: 'Checks your links for updates, and opens Claude sessions beside a board. Slack, Linear and Front connect through it.',
    missing: 'Claude Code isn’t installed on this Mac.',
    setupUrl: 'https://claude.com/claude-code',
  },
  github: {
    name: 'GitHub',
    use: 'Reads the pull requests and issues you link.',
    missing: 'GitHub’s command line tool isn’t installed on this Mac.',
    setupUrl: 'https://cli.github.com',
  },
  slack: {
    name: 'Slack',
    use: 'Reads the messages you link, and the replies to them.',
    missing: 'Slack hasn’t been added to your Claude account.',
    setupUrl: CONNECTORS_URL,
  },
  linear: {
    name: 'Linear',
    use: 'Reads the issues you link, and their comments.',
    missing: 'Linear hasn’t been added to your Claude account.',
    setupUrl: CONNECTORS_URL,
  },
  front: {
    name: 'Front',
    use: 'Boards can’t check emails yet. You can log in now or leave it for later.',
    missing: 'Front hasn’t been added to your Claude account.',
    setupUrl: CONNECTORS_URL,
  },
}

type StepProps = {
  id: AppId
  state: AppState
  isCurrent: boolean
  isSkipped: boolean
  onSkip: () => void
  onReturn: () => void
  onLookAgain: () => void
}

const Step = ({ id, state, isCurrent, isSkipped, onSkip, onReturn, onLookAgain }: StepProps) => {
  const { name, use, missing, setupUrl } = APPS[id]
  const openTerminal = useTerminals((terminals) => terminals.open)
  const isLoggingIn = useTerminals(({ tabs }) =>
    tabs.some(({ request }) => request.kind === 'login' && request.app === id),
  )
  const logIn = () => openTerminal({ kind: 'login', app: id }, `${name} login`)

  return (
    <Paper
      component="li"
      elevation={isCurrent ? 3 : 0}
      aria-current={isCurrent ? 'step' : undefined}
      sx={{ p: 2, bgcolor: isCurrent ? 'background.paper' : 'transparent' }}
    >
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        {state === 'checking' && <CircularProgress size={24} />}
        {state === 'connected' && <CheckCircle color="primary" />}
        {state !== 'checking' && state !== 'connected' && <RadioButtonUnchecked color="disabled" />}
        <Typography component="h2" sx={{ flexGrow: 1, fontWeight: 600 }}>
          {name}
        </Typography>
        {state === 'checking' && <Typography color="textSecondary">Checking…</Typography>}
        {state === 'connected' && <Typography color="textSecondary">Connected</Typography>}
        {isSkipped && state !== 'checking' && state !== 'connected' && (
          <Button size="small" onClick={onReturn}>
            Connect
          </Button>
        )}
      </Stack>
      {isCurrent && (
        <Stack spacing={2} sx={{ pl: 5, pt: 1 }}>
          <Typography>{use}</Typography>
          {state === 'missing' && <Typography>{missing}</Typography>}
          {state === 'failed' && <Typography>Couldn’t tell whether it’s connected.</Typography>}
          {isLoggingIn && <Typography>Follow the steps in the terminal on the right.</Typography>}
          <Stack direction="row" spacing={1}>
            {state === 'needs-login' && (
              <Button variant="contained" onClick={logIn}>
                {isLoggingIn ? 'Start over' : `Log in to ${name}`}
              </Button>
            )}
            {state === 'missing' && (
              <Button variant="contained" href={setupUrl} target="_blank">
                Set up {name}
              </Button>
            )}
            <Button onClick={onLookAgain}>Check again</Button>
            <Button onClick={onSkip}>Skip</Button>
          </Stack>
        </Stack>
      )}
    </Paper>
  )
}

/** Greets a new person and goes through the apps boards can read, one at a time. */
export default function Setup() {
  const { states, lookAgain } = useConnections()
  const [skipped, setSkipped] = useState<AppId[]>([])
  const isReturning = useStore((state) => state.hasFinishedSetup)
  const finishSetup = useStore((state) => state.finishSetup)

  // Connectors cannot log in without Claude, so skipping it skips them too.
  const isOut = (id: AppId) =>
    skipped.includes(id) ||
    (skipped.includes('claude') && states.claude !== 'connected' && id !== 'github')
  const waiting = APP_IDS.filter((id) => states[id] !== 'connected' && !isOut(id))
  const current = waiting[0]
  const isDone = waiting.length === 0

  const finish = () => {
    void window.api.finishSetup()
    finishSetup()
  }

  return (
    <Box component="main" sx={{ height: '100%', overflow: 'auto', p: 4 }}>
      <Stack spacing={3} sx={{ maxWidth: SETUP_WIDTH, mx: 'auto' }}>
        <Box>
          <Typography variant="h1" sx={{ mb: 1 }}>
            {isReturning ? 'Connections' : 'Welcome to Spinning Plates'}
          </Typography>
          <Typography>
            Connect the apps your work happens in, and a board can tell you what changed. It only
            reads from them, using your own logins on this Mac.
          </Typography>
        </Box>
        <Stack component="ol" spacing={1} sx={{ listStyle: 'none', p: 0, m: 0 }}>
          {APP_IDS.map((id) => (
            <Step
              key={id}
              id={id}
              state={states[id]}
              isCurrent={id === current && states[id] !== 'checking'}
              isSkipped={isOut(id)}
              onSkip={() => setSkipped([...skipped, id])}
              onReturn={() =>
                setSkipped(skipped.filter((other) => other !== id && other !== 'claude'))
              }
              onLookAgain={() => lookAgain(id)}
            />
          ))}
        </Stack>
        <Button
          variant={isDone ? 'contained' : 'text'}
          onClick={finish}
          sx={{ alignSelf: 'flex-start' }}
        >
          {isReturning && 'Done'}
          {!isReturning && (isDone ? 'Go to your boards' : 'Skip setup')}
        </Button>
      </Stack>
    </Box>
  )
}
