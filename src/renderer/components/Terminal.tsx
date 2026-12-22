import '@xterm/xterm/css/xterm.css'
import Box from '@mui/material/Box'
import { useTheme } from '@mui/material/styles'
import { FitAddon } from '@xterm/addon-fit'
import { Terminal as Xterm } from '@xterm/xterm'
import { useEffect, useRef } from 'react'
import type { TerminalRequest } from '@/shared/connections'
import { log } from '../log'
import { FONT_SIZES, SPACING, TERMINAL_FONT } from '../styles/styleConsts'
import { useTerminals } from '../terminals'

type Props = { request: TerminalRequest; isActive: boolean }

export default function Terminal({ request, isActive }: Props) {
  const { app } = useTheme()
  const element = useRef<HTMLDivElement>(null)
  const xterm = useRef<Xterm | null>(null)
  const noteExit = useTerminals((state) => state.noteExit)

  useEffect(() => {
    const container = element.current as HTMLDivElement
    const id = crypto.randomUUID()
    const terminal = new Xterm({ fontFamily: TERMINAL_FONT, fontSize: FONT_SIZES.small })
    const fit = new FitAddon()
    terminal.loadAddon(fit)
    terminal.open(container)
    fit.fit()
    xterm.current = terminal

    const stopData = window.api.onTerminalData((event) => {
      if (event.id === id) terminal.write(event.data)
    })
    const stopExit = window.api.onTerminalExit((endedId) => {
      if (endedId !== id) return
      terminal.write('\r\n\r\nFinished. You can close this tab.\r\n')
      noteExit(request)
    })
    terminal.onData((data) => void window.api.writeTerminal(id, data))
    terminal.onResize(({ cols, rows }) => void window.api.resizeTerminal(id, { cols, rows }))

    const { cols, rows } = terminal
    window.api.startTerminal(id, request, { cols, rows }).catch((error) => {
      log.error(error, { action: 'startTerminal' })
      terminal.write(`Could not start: ${error instanceof Error ? error.message : error}\r\n`)
    })

    const observer = new ResizeObserver(() => {
      // A hidden tab has no size, and fitting to it would squash the program to one column.
      if (container.offsetWidth > 0) fit.fit()
    })
    observer.observe(container)

    return () => {
      observer.disconnect()
      stopData()
      stopExit()
      void window.api.stopTerminal(id)
      terminal.dispose()
    }
  }, [request, noteExit])

  useEffect(() => {
    if (!xterm.current) return
    xterm.current.options.theme = {
      background: app.surface,
      foreground: app.text,
      cursor: app.text,
      cursorAccent: app.surface,
      selectionBackground: app.grid,
    }
  }, [app])

  useEffect(() => {
    if (isActive) xterm.current?.focus()
  }, [isActive])

  return (
    <Box
      sx={{ display: isActive ? 'block' : 'none', flexGrow: 1, minHeight: 0, p: `${SPACING.sm}px` }}
    >
      <div ref={element} style={{ height: '100%' }} />
    </Box>
  )
}
