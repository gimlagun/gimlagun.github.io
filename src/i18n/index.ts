import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { addressLanguage } from '@/lib/publicAddress'
import { readForTab, readJson, writeForTab, writeJson } from '@/lib/storage'
import en from '@/i18n/locales/en.json'
import es from '@/i18n/locales/es.json'
import eu from '@/i18n/locales/eu.json'

export const supportedLanguages = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'eu', label: 'Euskara' },
] as const

export type Language = (typeof supportedLanguages)[number]['code']

function isSupported(value: string): value is Language {
  return supportedLanguages.some((language) => language.code === value)
}

/**
 * The first of the user's preferred languages the app has, or English. Browsers list them in order
 * of preference and take the initial list from the OS. Regions are ignored: `es-MX` reads as `es`.
 */
export function preferredLanguage(preferences: readonly string[]): Language {
  for (const preference of preferences) {
    const [code = ''] = preference.toLowerCase().split('-')
    if (isSupported(code)) {
      return code
    }
  }
  return 'en'
}

/**
 * The language the user picked in the app. Until they pick one, the one of the address they came to
 * (`/es/...`), which stays for as long as the tab, or else their browser or OS preference.
 * `languageScript` in tools/publicPages.ts chooses the same way.
 */
function configuredLanguage(): Language {
  if (typeof window === 'undefined') {
    return 'en'
  }

  const stored = readJson<Language | null>('lang', null)
  if (stored && isSupported(stored)) {
    return stored
  }

  const asked = addressLanguage(window.location.pathname)
  if (asked) {
    writeForTab('address-language', asked)
    return asked
  }
  return preferredLanguage([readForTab('address-language') ?? '', ...navigator.languages])
}

/**
 * The document language and the manifest, which holds the texts of the install dialog and of the
 * icon's shortcuts. A manifest has one language, so there are three, for one and the same app.
 */
function syncDocumentLanguage(language: string): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language
    document
      .querySelector('link[rel="manifest"]')
      ?.setAttribute(
        'href',
        language === 'en' ? '/manifest.webmanifest' : `/manifest.${language}.webmanifest`,
      )
  }
}

const language = configuredLanguage()

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    es: { translation: es },
    eu: { translation: eu },
  },
  lng: language,
  fallbackLng: 'en',
  supportedLngs: ['en', 'es', 'eu'],
  initAsync: false,
  interpolation: { escapeValue: false },
})

// Keep the document language (used by assistive tech, spellcheck and
// hyphenation) in sync from the first render, not only after a switch.
syncDocumentLanguage(language)

i18n.on('languageChanged', (language) => {
  syncDocumentLanguage(language)
  if (typeof window !== 'undefined') {
    writeJson('lang', language)
  }
})

export default i18n
