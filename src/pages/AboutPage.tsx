import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useSync } from '@/hooks/useSync'
import { secondaryButton } from '@/lib/styles'

const pointKeys = ['privacy', 'offline'] as const

export function AboutPage() {
  const { t } = useTranslation()
  const { available } = useSync()

  return (
    <div className="flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('about.title')}</h1>
        <p className="mt-3 text-ink-muted">{t('about.intro')}</p>
      </header>

      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {pointKeys.map((key) => {
          const suffix = key === 'privacy' && available ? 'Sync' : ''

          return (
            <li key={key} className="rounded-2xl border border-line bg-surface-raised p-5">
              <h2 className="font-semibold">{t(`about.points.${key}.title${suffix}`)}</h2>
              <p className="mt-1.5 text-sm text-ink-muted">
                {t(`about.points.${key}.body${suffix}`)}
              </p>
            </li>
          )
        })}
      </ul>

      <div className="flex flex-wrap gap-3">
        <Link to="/data" className={secondaryButton}>
          {t('about.backup')}
        </Link>
        <Link to="/privacy" className={secondaryButton}>
          {t('privacy.title')}
        </Link>
        <Link to="/terms" className={secondaryButton}>
          {t('terms.title')}
        </Link>
      </div>
    </div>
  )
}
