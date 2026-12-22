import Store from 'electron-store'
import { z } from 'zod'
import { type ThemePreference, themePreferenceSchema } from '@/shared/themes'

const RECENTS_LIMIT = 50

const store = new Store<{
  theme: ThemePreference
  recents: string[]
  hasFinishedSetup: boolean
}>({
  defaults: { theme: 'system', recents: [], hasFinishedSetup: false },
})

// A theme can be removed between versions, so an unknown one falls back.
export const getThemePreference = (): ThemePreference =>
  themePreferenceSchema.catch('system').parse(store.get('theme'))

export const setThemePreference = (preference: ThemePreference): void =>
  store.set('theme', preference)

export const hasFinishedSetup = (): boolean => store.get('hasFinishedSetup') === true

export const finishSetup = (): void => store.set('hasFinishedSetup', true)

/** Paths of boards opened or saved, latest first. */
export const getRecents = (): string[] => z.array(z.string()).catch([]).parse(store.get('recents'))

export const forgetRecent = (target: string): void =>
  store.set(
    'recents',
    getRecents().filter((recent) => recent !== target),
  )

export const addRecent = (target: string): void => {
  forgetRecent(target)
  store.set('recents', [target, ...getRecents()].slice(0, RECENTS_LIMIT))
}
