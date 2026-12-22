import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { runCommand } from '../commands'
import { log } from '../log'

export default class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error, { componentStack }: ErrorInfo) {
    log.error(error, { componentStack })
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <Stack
        role="alert"
        spacing={2}
        sx={{ height: '100%', p: 4, justifyContent: 'center', alignItems: 'center' }}
      >
        <Typography variant="h1">The board couldn’t be drawn</Typography>
        <Typography>Your cards are still here. Save a copy, then try again.</Typography>
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={() => void runCommand('save-as')}>
            Save As…
          </Button>
          <Button onClick={() => this.setState({ hasError: false })}>Try Again</Button>
        </Stack>
      </Stack>
    )
  }
}
