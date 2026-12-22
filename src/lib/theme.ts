import { readJson, writeJson } from './storage'

export type ThemePreference = 'system' | 'light' | 'dark'

const THEME_KEY = 'theme'

export function readThemePreference(): ThemePreference {
  const stored = readJson<ThemePreference | null>(THEME_KEY, null)
  return stored === 'light' || stored === 'dark' ? stored : 'system'
}

export function setThemePreference(preference: ThemePreference): void {
  writeJson(THEME_KEY, preference)
  applyTheme(preference)
}

export function applyTheme(preference: ThemePreference): void {
  const prefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  const dark = preference === 'dark' || (preference === 'system' && prefersDark)

  document.documentElement.classList.toggle('dark', dark)

  const themeColor = document.querySelector('meta[name="theme-color"]')
  if (themeColor) {
    themeColor.setAttribute('content', dark ? '#151519' : '#f9f9fb')
  }
}
