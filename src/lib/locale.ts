import i18n from '@/i18n'

/**
 * The language configured in the app. Every localized value goes through it so
 * Intl never falls back to the browser or OS default.
 */
export function currentLanguage(): string {
  return i18n.resolvedLanguage ?? i18n.language
}

export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(currentLanguage(), options).format(value)
}

export function formatDate(value: Date | string, options: Intl.DateTimeFormatOptions): string {
  const date = typeof value === 'string' ? new Date(value) : value
  return new Intl.DateTimeFormat(currentLanguage(), options).format(date)
}
