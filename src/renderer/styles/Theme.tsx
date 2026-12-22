import CssBaseline from '@mui/material/CssBaseline'
import GlobalStyles from '@mui/material/GlobalStyles'
import { createTheme, type Theme, ThemeProvider } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { STATUSES, type Status } from '@/shared/board'
import { type ColorToken, resolveColor } from '@/shared/scales'
import { THEMES, type ThemePreference, type ThemeSpec } from '@/shared/themes'
import { FONT_FAMILY, FONT_SIZES, RADIUS } from './styleConsts'

type StatusKey = 'status' | 'statusFill'
type AppColors = Record<Exclude<keyof ThemeSpec['colors'], StatusKey>, string> &
  Record<StatusKey, Record<Status, string>>

declare module '@mui/material/styles' {
  interface Theme {
    app: AppColors
  }
  interface ThemeOptions {
    app: AppColors
  }
}

const buildTheme = ({ mode, colors }: ThemeSpec): Theme => {
  const { status, statusFill, ...rest } = colors
  const resolveStatuses = (tokens: Record<Status, ColorToken>) =>
    Object.fromEntries(STATUSES.map((name) => [name, resolveColor(tokens[name])]))
  const app = {
    ...Object.fromEntries(
      Object.entries(rest).map(([name, token]) => [name, resolveColor(token as ColorToken)]),
    ),
    status: resolveStatuses(status),
    statusFill: resolveStatuses(statusFill),
  } as AppColors

  return createTheme({
    app,
    palette: {
      mode,
      primary: { main: app.focus, contrastText: app.focusText },
      error: { main: app.error },
      background: { default: app.canvas, paper: app.surface },
      text: { primary: app.text, secondary: app.textMuted },
      divider: app.line,
    },
    shape: { borderRadius: RADIUS },
    typography: {
      fontFamily: FONT_FAMILY,
      h1: { fontSize: FONT_SIZES.heading, fontWeight: 600 },
      body1: { fontSize: FONT_SIZES.body },
      button: { textTransform: 'none' },
    },
  })
}

const globalStyles = ({ app }: Theme) => ({
  'html, body, #root': { height: '100%' },
  '.react-flow': {
    '--xy-background-color': app.canvas,
    '--xy-background-pattern-color': app.grid,
    '--xy-edge-stroke': app.line,
    '--xy-edge-stroke-selected': app.focus,
    '--xy-connectionline-stroke': app.focus,
    '--xy-handle-background-color': app.surface,
    '--xy-handle-border-color': app.line,
    '--xy-controls-button-background-color': app.surface,
    '--xy-controls-button-background-color-hover': app.surfaceHover,
    '--xy-controls-button-border-color': app.grid,
    '--xy-controls-button-color': app.text,
    '--xy-controls-button-color-hover': app.text,
    '--xy-resize-background-color': app.focus,
    '--xy-attribution-background-color': 'transparent',
  },
})

type Props = { initialPreference: ThemePreference; children: ReactNode }

export default function AppThemeProvider({ initialPreference, children }: Props) {
  const [preference, setPreference] = useState(initialPreference)
  const isSystemDark = useMediaQuery('(prefers-color-scheme: dark)', { noSsr: true })
  useEffect(() => window.api.onThemePreference(setPreference), [])

  const id = preference === 'system' ? (isSystemDark ? 'dark' : 'light') : preference
  const theme = useMemo(() => buildTheme(THEMES[id]), [id])

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      <GlobalStyles styles={globalStyles} />
      {children}
    </ThemeProvider>
  )
}
