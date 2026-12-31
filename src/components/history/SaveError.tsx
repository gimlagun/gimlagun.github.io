import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

/** A write to browser storage failed: says so and points to the backup download. */
export function SaveError() {
  const { t } = useTranslation()

  return (
    <p role="alert" className="text-detail font-medium text-danger">
      {t('history.saveError')}{' '}
      <Link to="/data" className="inline-flex min-h-8 items-center underline underline-offset-4">
        {t('data.exportAction')}
      </Link>
    </p>
  )
}
