import i18next from 'i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { preferredLanguage } from '@/i18n'
import { readJson, writeJson } from '@/lib/storage'

describe('preferredLanguage', () => {
  it.each([
    [['es-MX', 'en'], 'es'],
    [['eu-ES', 'es-ES', 'en'], 'eu'],
    [['fr-FR', 'es', 'en'], 'es'],
    [['en-GB', 'es'], 'en'],
    [['fr', 'de'], 'en'],
    [[], 'en'],
  ])('reads %j as %s', (preferences, expected) => {
    expect(preferredLanguage(preferences)).toBe(expected)
  })
})

describe('starting language', () => {
  beforeEach(() => {
    vi.resetModules()
    // i18next is one shared instance: drop the listener the test setup's import left on it, so each
    // import below behaves like a fresh page load.
    i18next.off('languageChanged')
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['es-ES', 'en'])
  })

  afterEach(() => {
    vi.restoreAllMocks()
    window.sessionStorage.clear()
    window.history.replaceState(null, '', '/')
    document.documentElement.lang = 'en'
  })

  it('follows the browser until the user picks a language, without storing it', async () => {
    const { default: i18n } = await import('@/i18n')
    expect(i18n.language).toBe('es')
    expect(document.documentElement.lang).toBe('es')
    expect(readJson('lang', null)).toBeNull()
  })

  it('keeps the language the user picked', async () => {
    writeJson('lang', 'eu')
    const { default: i18n } = await import('@/i18n')
    expect(i18n.language).toBe('eu')
  })

  it('speaks the language of the address for as long as the tab, without storing it', async () => {
    window.history.replaceState(null, '', '/eu/errutinak')
    expect((await import('@/i18n')).default.language).toBe('eu')
    expect(readJson('lang', null)).toBeNull()

    vi.resetModules()
    window.history.replaceState(null, '', '/routines')
    expect((await import('@/i18n')).default.language).toBe('eu')
  })

  it('prefers the language the user picked over the one of the address', async () => {
    writeJson('lang', 'en')
    window.history.replaceState(null, '', '/eu')
    expect((await import('@/i18n')).default.language).toBe('en')
  })

  it('points to the manifest in its language, also after a change', async () => {
    const link = document.createElement('link')
    link.rel = 'manifest'
    document.head.append(link)

    const { default: i18n } = await import('@/i18n')
    expect(link.getAttribute('href')).toBe('/manifest.es.webmanifest')
    await i18n.changeLanguage('en')
    expect(link.getAttribute('href')).toBe('/manifest.webmanifest')
    link.remove()
  })
})
