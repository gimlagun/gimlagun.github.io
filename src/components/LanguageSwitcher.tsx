import { useTranslation } from 'react-i18next'
import { supportedLanguages, type Language } from '@/i18n'

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation()

  const current =
    supportedLanguages.find((language) => language.code === i18n.resolvedLanguage)?.code ?? 'en'

  return (
    <label className="inline-flex items-center">
      <span className="sr-only">{t('common.language')}</span>
      <select
        value={current}
        onChange={(event) => void i18n.changeLanguage(event.target.value as Language)}
        className="h-10 min-w-0 cursor-pointer rounded-lg border border-line-strong bg-surface-raised px-2.5 text-detail font-medium text-ink transition-colors hover:border-ink-muted"
      >
        {supportedLanguages.map((language) => (
          <option key={language.code} value={language.code}>
            {language.label}
          </option>
        ))}
      </select>
    </label>
  )
}
