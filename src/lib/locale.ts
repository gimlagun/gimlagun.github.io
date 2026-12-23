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

/** Formats a local date key (YYYY-MM-DD) without the UTC shift of `new Date(key)`. */
export function formatDateKey(dateKey: string, options: Intl.DateTimeFormatOptions): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey)
  if (!match) {
    return dateKey
  }

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return formatDate(date, options)
}
