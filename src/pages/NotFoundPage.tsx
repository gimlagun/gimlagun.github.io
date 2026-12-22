import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <p className="text-sm font-semibold text-accent">404</p>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('notFound.title')}</h1>
      <p className="max-w-md text-ink-muted">{t('notFound.body')}</p>
      <Link
        to="/"
        className="mt-2 inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90"
      >
        {t('notFound.backHome')}
      </Link>
    </div>
  )
}
