import { useTranslation } from 'react-i18next'
import { exerciseCount, totalEntries } from '@/lib/blockHelpers'
import { formatEstimate } from '@/lib/format'
import type { Routine } from '@/lib/routines'
import { routineEstimate } from '@/lib/timeEstimate'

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
      {t('routines.exercises')}: {exerciseCount(routine.blocks)} · {t('routines.sets')}:{' '}
      {totalEntries(routine.blocks)} · {t('routines.estimatedTime')}:{' '}
      {formatEstimate(routineEstimate(routine.blocks))}
    </p>
  )
}
