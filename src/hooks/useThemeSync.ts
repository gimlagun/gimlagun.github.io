import { useEffect } from 'react'
import { applyTheme, readThemePreference } from '@/lib/theme'

/** Applies the saved theme and keeps it in sync with the system preference. */
export function useThemeSync() {
  useEffect(() => {
    applyTheme(readThemePreference())

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => applyTheme(readThemePreference())
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])
}
