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

function detectLanguage(): Language {
  if (typeof window === 'undefined') {
    return 'en'
  }

  const stored = readJson<Language | null>('lang', null)
  if (stored && isSupported(stored)) {
    return stored
  }

  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language]
  for (const candidate of candidates) {
    const base = candidate.split('-')[0]
    if (base && isSupported(base)) {
      return base
    }
  }

  return 'en'
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    es: { translation: es },
    eu: { translation: eu },
  },
  lng: detectLanguage(),
  fallbackLng: 'en',
  supportedLngs: ['en', 'es', 'eu'],
  initAsync: false,
  interpolation: { escapeValue: false },
})

i18n.on('languageChanged', (language) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language
  }
  if (typeof window !== 'undefined') {
    writeJson('lang', language)
  }
})

export default i18n
