import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { exercisePath } from '@/lib/exercisePath'
import { formatDate } from '@/lib/locale'
import type { LoggedResult } from '@/lib/loggedResults'
import { formatMetricValue } from '@/lib/metrics'
import { exerciseKey } from '@/lib/progression'
import { formatWeight, type WeightUnit } from '@/lib/units'
import { ActivityRow } from './ActivityRow'

/** A result logged by hand, listed among the workouts. It is edited on the log page. */
export function LoggedCard({ result, unit }: { result: LoggedResult; unit: WeightUnit }) {
  const { t } = useTranslation()
  const date = formatDate(result.performedAt, { dateStyle: 'medium' })

  return (
    <ActivityRow
      id={`session-${result.id}`}
      at={result.performedAt}
      name={result.exerciseName}
      detail={t('history.loggedByHand')}
    >
      <p className="text-reading tabular-nums">
        {result.sets
          .map(
            (set) =>
              formatMetricValue(result.metric, set.value) +
              (set.weightKg !== null ? ` × ${formatWeight(set.weightKg, unit)} ${unit}` : ''),
          )
          .join(' · ')}
      </p>
      <div className="flex flex-wrap gap-x-5">
        <Link
          to={exercisePath(exerciseKey(result))}
          className="inline-flex min-h-11 items-center text-detail font-medium text-accent underline-offset-4 hover:underline"
        >
          {t('progress.title')}
        </Link>
        <Link
          to="/log"
          aria-label={t('history.manageLogged', { name: result.exerciseName, date })}
          className="inline-flex min-h-11 items-center text-detail font-medium text-accent underline-offset-4 hover:underline"
        >
          {t('history.manage')}
        </Link>
      </div>
    </ActivityRow>
  )
}
