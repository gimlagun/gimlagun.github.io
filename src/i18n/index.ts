import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { readJson, writeJson } from '@/lib/storage'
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
 * The language configured in the app. The browser or OS language is never
 * used: until the user picks one, the interface stays in English.
 */
function configuredLanguage(): Language {
  if (typeof window === 'undefined') {
    return 'en'
  }

  const stored = readJson<Language | null>('lang', null)
  return stored && isSupported(stored) ? stored : 'en'
}

function syncDocumentLanguage(language: string): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language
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
