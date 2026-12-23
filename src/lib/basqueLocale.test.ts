// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import { formatBasqueDate } from './basqueLocale'
import { formatDate, formatNumber } from './locale'

const date = new Date(2026, 9, 26, 18, 5)

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Basque fallback', () => {
  it.each<Intl.DateTimeFormatOptions>([
    { dateStyle: 'full' },
    { dateStyle: 'long' },
    { dateStyle: 'medium' },
    { dateStyle: 'medium', timeStyle: 'short' },
    { day: 'numeric', month: 'short' },
    { month: 'long' },
    { month: 'long', year: 'numeric' },
    { month: 'short', year: 'numeric' },
    { month: 'long', day: 'numeric' },
    { weekday: 'short', day: 'numeric', month: 'short' },
    { weekday: 'long' },
    { year: 'numeric' },
    { year: 'numeric', month: '2-digit', day: '2-digit' },
  ])('matches the CLDR output for %o', (options) => {
    // Node ships full locale data, so Intl is the reference here.
    expect(formatBasqueDate(date, options)).toBe(
      new Intl.DateTimeFormat('eu', options).format(date),
    )
  })

  it('formats Basque without falling back to English when the data is missing', async () => {
    await i18n.changeLanguage('eu')
    vi.spyOn(Intl.NumberFormat, 'supportedLocalesOf').mockReturnValue([])

    expect(formatNumber(35752.5)).toBe('35.752,5')
    expect(formatNumber(1234.5)).toBe('1.234,5')
    expect(formatDate(date, { dateStyle: 'medium' })).toBe('2026(e)ko urr. 26(a)')
  })
})
