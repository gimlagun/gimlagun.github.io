import { useTranslation } from 'react-i18next'
import { exerciseCount, totalEntries } from '@/lib/blockHelpers'
import { formatEstimate } from '@/lib/format'
import type { Routine } from '@/lib/routines'
import { routineEstimate } from '@/lib/timeEstimate'

/** One-line summary of a routine: exercises, sets and estimated time. What it has none of is left out. */
export function RoutineStats({
  routine,
  className,
  withSets = true,
}: {
  routine: Pick<Routine, 'blocks'>
  className?: string
  withSets?: boolean
}) {
  const { t } = useTranslation()
  const exercises = exerciseCount(routine.blocks)
  // An AMRAP has no number of sets.
  const sets = totalEntries(routine.blocks)
  const seconds = routineEstimate(routine.blocks)

  return (
    <p className={`text-detail font-medium ${className ?? ''}`}>
      {[
        exercises > 0 && t('plans.exerciseCount', { count: exercises }),
        withSets && sets > 0 && t('progress.setCount', { count: sets }),
        seconds > 0 && formatEstimate(seconds),
      ]
        .filter(Boolean)
        .join(' · ')}
    </p>
  )
}
