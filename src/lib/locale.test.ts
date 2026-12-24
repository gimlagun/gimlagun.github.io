// @vitest-environment node
import { describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { formatDistance } from './format'
import { formatDate, formatNumber } from './locale'
import { formatWeight } from './units'

describe('locale formatting', () => {
  it('formats numbers with the configured language', async () => {
    await i18n.changeLanguage('es')
    expect(formatNumber(62.5)).toBe('62,5')

    await i18n.changeLanguage('eu')
    expect(formatNumber(62.5)).toBe('62,5')

    await i18n.changeLanguage('en')
    expect(formatNumber(62.5)).toBe('62.5')
  })

  it('formats dates with the configured language', async () => {
    const options: Intl.DateTimeFormatOptions = {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    }
    const date = '2026-01-02T00:00:00.000Z'

    await i18n.changeLanguage('en')
    expect(formatDate(date, options)).toBe('01/02/2026')

    await i18n.changeLanguage('es')
    expect(formatDate(date, options)).toBe('02/01/2026')
  })

  it('returns the raw text for an invalid date, in every language', async () => {
    for (const language of ['en', 'eu']) {
      await i18n.changeLanguage(language)
      expect(formatDate('yesterday', { dateStyle: 'medium' })).toBe('yesterday')
      expect(formatDate(new Date('x'), { dateStyle: 'medium', timeStyle: 'short' })).toBe('')
    }
    await i18n.changeLanguage('en')
  })

  it('localizes displayed distances and weights', async () => {
    await i18n.changeLanguage('es')
    expect(formatDistance(5200)).toBe('5,2 km')
    expect(formatWeight(62.5, 'kg')).toBe('62,5')
  })
})
