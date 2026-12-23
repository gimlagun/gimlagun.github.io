import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ExerciseFigure } from '@/components/ExerciseFigure'
import { useBreakpoint } from '@/hooks/useBreakpoint'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { lastPerformedSets, type LastPerformance, type PerformanceSource } from '@/lib/history'
import { formatMetricValue } from '@/lib/metrics'
import type { Exercise } from '@/lib/routines'
import { formatWeight } from '@/lib/units'

export function ExerciseDetails({
  exerciseName,
  catalogId,
  description,
}: {
  exerciseName: string
  catalogId: string | null
  description: string
}) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  const breakpoint = useBreakpoint()
  // Small screens hide details by default because there is no room; expanding
  // shows them. Larger screens show them by default.
  const hasRoomForDetails = breakpoint !== 'mobile'
  const shown = expanded || hasRoomForDetails

  if (!catalogId && !description) {
    return null
  }

  return (
    <div className="mt-1">
      {shown && catalogId ? (
        <ExerciseFigure
          catalogId={catalogId}
          label={exerciseName}
          className="h-32 w-full sm:h-40"
        />
      ) : null}
      {description ? (
        <p id={id} className={`text-sm text-ink-muted ${shown ? 'block' : 'hidden'}`}>
          {description}
        </p>
      ) : null}
      {hasRoomForDetails ? null : (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls={description ? id : undefined}
          className="mt-1 text-xs font-semibold text-accent underline-offset-4 hover:underline"
        >
          {expanded ? t('workout.hideDetails') : t('workout.showDetails')}
        </button>
      )}
    </div>
  )
}

export function LastPerformanceHint({ performance }: { performance: LastPerformance | null }) {
  const { t } = useTranslation()
  const unit = useWeightUnit()

  if (!performance) {
    return null
  }

  const shown = performance.sets.slice(0, 4)

  return (
    <p className="mt-1 text-xs text-ink-muted">
      <span className="font-medium">{t('workout.lastTime')}:</span>{' '}
      {shown.map((item, index) => (
        <span key={`${item.roundIndex}-${item.setIndex}`}>
          {index > 0 ? ' · ' : ''}
          {formatMetricValue(item.target.metric, item.actual.value)}
          {item.actual.weightKg !== null
            ? ` × ${formatWeight(item.actual.weightKg, unit)} ${unit}`
            : ''}
        </span>
      ))}
      {performance.sets.length > shown.length ? ` +${performance.sets.length - shown.length}` : ''}
    </p>
  )
}

export function ExerciseSummaryList({
  exercises,
  pastPerformance,
}: {
  exercises: Exercise[]
  pastPerformance: PerformanceSource[]
}) {
  const unit = useWeightUnit()

  return (
    <ul className="mt-3 flex flex-col gap-1">
      {exercises.map((exercise) => (
        <li
          key={exercise.id}
          className="rounded-lg border border-line bg-surface px-3 py-2 text-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium">{exercise.name}</span>
            <span className="text-xs text-ink-muted">
              {formatMetricValue(exercise.target.metric, exercise.target.value)}
              {exercise.target.weightKg !== null
                ? ` · ${formatWeight(exercise.target.weightKg, unit)} ${unit}`
                : ''}
            </span>
          </div>
          <ExerciseDetails
            exerciseName={exercise.name}
            catalogId={exercise.catalogId}
            description={exercise.description}
          />
          <LastPerformanceHint performance={lastPerformedSets(pastPerformance, exercise)} />
        </li>
      ))}
    </ul>
  )
}
