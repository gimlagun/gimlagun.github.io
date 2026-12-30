import { useTranslation } from 'react-i18next'
import { ExerciseFigure } from '@/components/ExerciseFigure'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { targetLine } from '@/components/workout/runView'
import type { Stage } from '@/lib/workoutStage'

/**
 * The moving figures of the workout screen. They never leave it: one fills the space, and a list
 * done at the user's own pace shows every exercise with what it asks for. The background changes
 * while the figure is the one to prepare for, which can be told from across the room.
 */
export function StageFigures({
  stage,
  beside,
}: {
  stage: Stage
  /** Only shown beside the numbers: above them its place is taken, and `NowStrip` has the figure. */
  beside: boolean
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const { items } = stage
  const [single] = items
  const background = stage.state === 'next' ? 'bg-accent-soft' : 'bg-surface-raised'
  const visibility = beside ? 'not-wide:hidden' : ''

  if (items.length === 1 && single?.catalogId) {
    return (
      <div
        className={`min-h-0 min-w-0 p-2 transition-colors duration-300 sm:p-4 ${background} ${visibility}`}
      >
        <ExerciseFigure
          catalogId={single.catalogId}
          label={single.name}
          performance={stage.performance ?? undefined}
          className="size-full"
        />
      </div>
    )
  }

  const columns =
    items.length === 3
      ? 'grid-cols-2 compact:not-wide:grid-cols-3'
      : items.length <= 4
        ? 'grid-cols-2'
        : 'grid-cols-3'

  return (
    <ul
      className={`grid min-h-0 min-w-0 auto-rows-[minmax(min-content,1fr)] gap-px overflow-y-auto transition-colors duration-300 ${background} ${columns} ${visibility}`}
    >
      {items.map((item) => (
        <li
          key={item.id}
          className={`flex min-h-0 min-w-0 flex-col items-center justify-center gap-1 p-1.5 text-center sm:p-2 shadow-[0_0_0_1px_var(--line)] ${
            items.length === 3 ? 'first:col-span-2 compact:not-wide:first:col-span-1' : ''
          }`}
        >
          {item.catalogId ? (
            // Out of the flow: the row is as high as its share, not as the drawing would like.
            <div className="relative min-h-14 w-full flex-1">
              <ExerciseFigure
                catalogId={item.catalogId}
                label={item.name}
                className="absolute inset-0 size-full"
              />
            </div>
          ) : null}
          <p className="max-w-full text-xs leading-tight font-medium sm:text-base roomy:text-xl display:text-2xl">
            {item.name}
            {item.exercise ? (
              <span className="block font-semibold text-accent tabular-nums">
                {targetLine(item.exercise, t, unit, {
                  round: stage.segment?.round ?? 0,
                  hideValue: stage.block?.format.kind === 'forTime' && item.varies,
                  short: true,
                })}
              </span>
            ) : null}
            {item.exercise.note ? (
              <span
                title={item.exercise.note}
                className="block line-clamp-1 font-normal text-ink-muted"
              >
                {item.exercise.note}
              </span>
            ) : null}
          </p>
        </li>
      ))}
    </ul>
  )
}
