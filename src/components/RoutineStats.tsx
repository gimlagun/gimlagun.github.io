import { useTranslation } from 'react-i18next'
import { routineEstimatedSeconds, routineExerciseCount, routineTotalSets } from '@/lib/blocks'
import { formatEstimate } from '@/lib/format'
import type { Routine } from '@/lib/routines'

/** One-line summary of a routine: exercises, sets and estimated time. */
export function RoutineStats({
  routine,
  className,
}: {
  routine: Pick<Routine, 'blocks'>
  className?: string
}) {
  const { t } = useTranslation()

  return (
    <p className={`text-xs font-medium text-ink-muted ${className ?? ''}`}>
      {t('routines.exercises')}: {routineExerciseCount(routine)} · {t('routines.sets')}:{' '}
      {routineTotalSets(routine)} · {t('routines.estimatedTime')}:{' '}
      {formatEstimate(routineEstimatedSeconds(routine))}
    </p>
  )
}
