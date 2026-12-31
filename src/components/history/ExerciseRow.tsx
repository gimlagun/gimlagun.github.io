import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { exercisePath, exerciseRowId } from '@/lib/exercisePath'
import type { ProgressPeriod } from '@/lib/progressPeriod'
import { bestSetLabel, shownSeries } from '@/lib/progressText'
import type { ExerciseProgress } from '@/lib/progression'
import { trendShape } from '@/lib/trendShape'
import type { WeightUnit } from '@/lib/units'
import { StarIcon } from './StarIcon'
import { TrendLine } from './TrendLine'

/** One exercise to scan: the best set of its last session and how it changed in the period. */
export function ExerciseRow({
  exercise,
  name,
  unit,
  period,
  isFavorite,
  onOpen,
}: {
  /** Only what was done in the chosen period. */
  exercise: ExerciseProgress
  name: string
  unit: WeightUnit
  period: ProgressPeriod
  isFavorite: boolean
  onOpen: () => void
}) {
  const { t } = useTranslation()
  const last = exercise.sessions[0]
  const { kind, points, changed, change } = shownSeries(exercise, unit, t)

  return (
    <Link
      id={exerciseRowId(exercise.key)}
      to={{
        pathname: exercisePath(exercise.key),
        search: period === 'all' ? '' : `?period=${period}`,
      }}
      state={{ fromProgress: true }}
      onClick={onOpen}
      className="flex h-full min-h-16 items-center gap-3 rounded-xl border border-line bg-surface-raised px-3 py-2 transition-colors hover:border-accent sm:px-4"
    >
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-detail leading-5 font-semibold break-words sm:text-base">
          {isFavorite ? (
            <>
              <StarIcon filled className="mr-1 inline size-4 align-text-bottom text-accent" />
              <span className="sr-only">{t('progress.favoriteMark')} </span>
            </>
          ) : null}
          {name}
        </span>{' '}
        <span className="block text-detail text-ink-muted tabular-nums">
          {last ? bestSetLabel(exercise, last, unit, t) : t('progress.noResults')}
        </span>
      </span>{' '}
      {changed ? (
        <span className="flex w-24 shrink-0 flex-col items-end gap-1 sm:w-32">
          <TrendLine points={trendShape(points).points} className="h-6 w-full" />
          {change === null ? null : (
            <span className="text-right text-detail font-medium tabular-nums">
              {kind === 'oneRepMax' ? `${t('progress.estimatedOneRepMax')} ` : ''}
              <span className="whitespace-nowrap">{change}</span>
            </span>
          )}
        </span>
      ) : null}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="-mr-1 size-4 shrink-0 text-ink-muted"
      >
        <path d="m9 6 6 6-6 6" />
      </svg>
    </Link>
  )
}
