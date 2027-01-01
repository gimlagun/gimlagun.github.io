import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { usePlans } from '@/hooks/usePlans'

/**
 * Reminder that plans are general guidance, not professional advice: in full until the user has a plan,
 * and then one line with a link to the terms, which say the same.
 */
export function PlanDisclaimer({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const { plans } = usePlans()
  const titleId = useId()

  if (plans.length > 0) {
    return (
      <aside aria-labelledby={titleId} className={`text-detail text-ink-muted ${className}`}>
        <p>
          <span id={titleId}>{t('plans.disclaimer.title')}</span>.{' '}
          <Link to="/terms#health" className="font-medium text-accent underline underline-offset-4">
            {t('plans.disclaimer.more')}
          </Link>
        </p>
      </aside>
    )
  }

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
