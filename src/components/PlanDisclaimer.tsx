import { useId } from 'react'
import { useTranslation } from 'react-i18next'

/** Reminder that plans are general guidance, not professional advice. */
export function PlanDisclaimer({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const titleId = useId()

  return (
    <aside
      aria-labelledby={titleId}
      className={`rounded-xl border border-line bg-surface px-4 py-3 text-detail text-ink-muted ${className}`}
    >
      <p id={titleId} className="font-medium text-ink">
        {t('plans.disclaimer.title')}
      </p>
      <p className="mt-1">{t('plans.disclaimer.body')}</p>
    </aside>
  )
}
