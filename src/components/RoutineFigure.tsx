import type { Routine } from '@/lib/routines'
import { routineFigureId } from '@/lib/routineSummary'
import { ExerciseThumbnail } from './ExerciseThumbnail'

/** The still figure of the first exercise of a routine. Without one, the space stays, so that rows line up. */
export function RoutineFigure({
  routine,
  className = 'size-20',
}: {
  routine: Pick<Routine, 'blocks'>
  className?: string
}) {
  const figure = routineFigureId(routine.blocks)
  return (
    <span aria-hidden="true" className={`flex shrink-0 rounded-xl bg-surface ${className}`}>
      {figure ? <ExerciseThumbnail catalogId={figure} className="size-full" /> : null}
    </span>
  )
}
