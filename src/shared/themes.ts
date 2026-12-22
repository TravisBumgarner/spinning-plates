import { z } from 'zod'
import { STATUSES, type Status } from './board'
import type { ColorToken, ScaleName, Step } from './scales'

export type ThemeSpec = {
  name: string
  mode: 'light' | 'dark'
  colors: {
    canvas: ColorToken
    grid: ColorToken
    surface: ColorToken
    surfaceHover: ColorToken
    text: ColorToken
    textMuted: ColorToken
    line: ColorToken
    focus: ColorToken
    focusText: ColorToken
    error: ColorToken
    /** The stripe and label, readable on `statusFill`. */
    status: Record<Status, ColorToken>
    statusFill: Record<Status, ColorToken>
  }
}

const STATUS_SCALES: Record<Status, ScaleName> = {
  'To Do': 'indigo',
  'In Progress': 'teal',
  'To Discuss': 'ochre',
  'Awaiting Input': 'clay',
  'More Detail': 'plum',
  Done: 'moss',
  Unchanged: 'stone',
}

const statusColors = (step: Step) =>
  Object.fromEntries(
    STATUSES.map((status) => [status, `${STATUS_SCALES[status]}-${step}`]),
  ) as Record<Status, ColorToken>

export const THEMES = {
  light: {
    name: 'Light',
    mode: 'light',
    colors: {
      canvas: 'stone-100',
      grid: 'stone-400',
      surface: 'white',
      surfaceHover: 'stone-100',
      text: 'stone-950',
      textMuted: 'stone-700',
      line: 'stone-600',
      focus: 'teal-600',
      focusText: 'white',
      error: 'clay-700',
      status: statusColors(700),
      statusFill: statusColors(200),
    },
  },
  dark: {
    name: 'Dark',
    mode: 'dark',
    colors: {
      canvas: 'stone-950',
      grid: 'stone-700',
      surface: 'stone-900',
      surfaceHover: 'stone-800',
      text: 'stone-100',
      textMuted: 'stone-300',
      line: 'stone-500',
      focus: 'teal-400',
      focusText: 'stone-950',
      error: 'clay-300',
      status: statusColors(300),
      statusFill: statusColors(800),
    },
  },
} satisfies Record<string, ThemeSpec>

export type ThemeId = keyof typeof THEMES
export const THEME_IDS = Object.keys(THEMES) as [ThemeId, ...ThemeId[]]

/** `system` follows macOS between the `light` and `dark` themes. */
export const themePreferenceSchema = z.enum(['system', ...THEME_IDS])
export type ThemePreference = z.infer<typeof themePreferenceSchema>
