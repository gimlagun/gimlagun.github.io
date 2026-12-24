import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ExerciseFigure } from '@/components/ExerciseFigure'
import { exerciseCatalogById, localizedText } from '@/data/exercises'
import { useBreakpoint } from '@/hooks/useBreakpoint'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { exerciseCatalogId, exerciseDescription, exerciseName } from '@/lib/exerciseRef'
import { lastPerformedSets, type LastPerformance, type PerformanceSource } from '@/lib/history'
import { formatMetricValue } from '@/lib/metrics'
import type { Exercise } from '@/lib/routines'
import { formatWeight } from '@/lib/units'

export function ExerciseDetails({ exercise }: { exercise: Exercise }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const [expanded, setExpanded] = useState(false)
  const id = useId()
  const breakpoint = useBreakpoint()
  // Small screens hide details by default because there is no room; expanding
  // shows them. Larger screens show them by default.
  const hasRoomForDetails = breakpoint !== 'mobile'
  const shown = expanded || hasRoomForDetails

  const catalogId = exerciseCatalogId(exercise.ref)
  const name = exerciseName(exercise.ref, language)
  const description = exerciseDescription(exercise.ref, language)
  const catalogExercise = catalogId ? exerciseCatalogById.get(catalogId) : undefined
  const instructions = catalogExercise?.instructions
    ? localizedText(catalogExercise.instructions, language)
    : null

  if (!catalogId && !description && !instructions) {
    return null
  }

  return (
    <div className="mt-1">
      {shown && catalogId ? (
        <ExerciseFigure catalogId={catalogId} label={name} className="h-32 w-full sm:h-40" />
      ) : null}
      <div id={id}>
        {description ? (
          <p className={`text-sm text-ink-muted ${shown ? 'block' : 'hidden'}`}>{description}</p>
        ) : null}
        {instructions ? (
          <div className={`mt-1 ${shown ? 'block' : 'hidden'}`}>
            <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
              {t('catalog.instructions')}
            </span>
            <p className="text-sm text-ink-muted">{instructions}</p>
          </div>
        ) : null}
      </div>
      {hasRoomForDetails ? null : (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls={id}
          className="-mb-2 inline-flex min-h-11 items-center text-xs font-semibold text-accent underline-offset-4 hover:underline"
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
        <span key={`${item.roundIndex}-${item.setIndex}-${item.side ?? 'both'}`}>
          {index > 0 ? ' · ' : ''}
          {formatMetricValue(item.target.metric, item.actual.value)}
          {item.side ? ` (${t(`workout.sides.${item.side}`)})` : ''}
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
  hideValue = false,
}: {
  exercises: Exercise[]
  /** In a ladder the scheme sets the reps, not the target of the exercise. */
  hideValue?: boolean
  pastPerformance: PerformanceSource[]
}) {
  const unit = useWeightUnit()
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language

  return (
    <ul className="mt-3 flex flex-col gap-1">
      {exercises.map((exercise) => (
        <li
          key={exercise.id}
          className="rounded-lg border border-line bg-surface px-3 py-2 text-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium">{exerciseName(exercise.ref, language)}</span>
            <span className="text-xs text-ink-muted">
              {[
                hideValue ? null : formatMetricValue(exercise.target.metric, exercise.target.value),
                exercise.perSide ? t('routines.perSide') : null,
                exercise.target.weightKg === null
                  ? null
                  : `${formatWeight(exercise.target.weightKg, unit)} ${unit}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
          <ExerciseDetails exercise={exercise} />
          <LastPerformanceHint
            performance={lastPerformedSets(pastPerformance, exercise, language)}
          />
        </li>
      ))}
    </ul>
  )
}
