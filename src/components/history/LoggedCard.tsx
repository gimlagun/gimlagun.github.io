import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { exercisePath } from '@/lib/exercisePath'
import { formatDate } from '@/lib/locale'
import type { LoggedResult } from '@/lib/loggedResults'
import { formatMetricValue } from '@/lib/metrics'
import { exerciseKey } from '@/lib/progression'
import { formatWeight, type WeightUnit } from '@/lib/units'

/** A result logged by hand, listed among the workouts. It is edited on the log page. */
export function LoggedCard({ result, unit }: { result: LoggedResult; unit: WeightUnit }) {
  const { t } = useTranslation()
  const date = formatDate(result.performedAt, { dateStyle: 'medium' })

  return (
    <article className="rounded-2xl border border-dashed border-line bg-surface-raised p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          <Link
            to={exercisePath(exerciseKey(result))}
            className="underline decoration-line-strong underline-offset-4 hover:decoration-current"
          >
            {result.exerciseName}
          </Link>
        </h3>
        <span className="rounded-full border border-line px-2.5 py-0.5 text-detail font-medium text-ink-muted">
          {t('history.loggedByHand')}
        </span>
      </div>
      <p className="text-detail text-ink-muted">{date}</p>
      <p className="mt-1 text-reading tabular-nums">
        {result.sets
          .map(
            (set) =>
              formatMetricValue(result.metric, set.value) +
              (set.weightKg !== null ? ` × ${formatWeight(set.weightKg, unit)} ${unit}` : ''),
          )
          .join(' · ')}
      </p>
      <Link
        to="/log"
        aria-label={t('history.manageLogged', { name: result.exerciseName, date })}
        className="inline-flex min-h-11 items-center text-detail font-medium text-accent underline-offset-4 hover:underline"
      >
        {t('history.manage')}
      </Link>
    </article>
  )
}
