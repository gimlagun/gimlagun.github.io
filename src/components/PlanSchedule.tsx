import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useRoutines } from '@/hooks/useRoutines'
import { routineEstimatedSeconds, routineExerciseCount } from '@/lib/blocks'
import { formatEstimate } from '@/lib/format'
import { formatDateKey } from '@/lib/locale'
import { isoWeekday, planSlotDate, planWeekIndex } from '@/lib/planProgress'
import type { TrainingPlan } from '@/lib/plans'
import { compactButton, compactPrimaryButton } from '@/lib/styles'
import { Chevron } from './Chevron'
import { RoutineBlockSummary } from './RoutineBlockSummary'
import { RoutineStats } from './RoutineStats'

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const

function PlanDayRow({
  plan,
  weekIndex,
  weekday,
  date,
  isToday,
}: {
  plan: TrainingPlan
  weekIndex: number | null
  weekday: number
  date: string | null
  isToday: boolean
}) {
  const { t } = useTranslation()
  const { getRoutine } = useRoutines()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const routineId = plan.days.find((day) => day.weekday === weekday)?.routineId ?? null
  const routine = routineId ? getRoutine(routineId) : undefined

  return (
    <li className={isToday ? 'bg-accent-soft/40' : undefined}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-current={isToday ? 'date' : undefined}
        className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 text-left transition-colors hover:bg-surface"
      >
        <span className="min-w-0">
          <span className="flex flex-wrap items-baseline gap-2">
            <span className="text-sm font-semibold">{t(`planWeek.weekdaysLong.${weekday}`)}</span>
            {date ? (
              <span className="text-xs text-ink-muted tabular-nums">
                {formatDateKey(date, { day: 'numeric', month: 'short' })}
              </span>
            ) : null}
            {isToday ? (
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
                {t('plans.todayTitle')}
              </span>
            ) : null}
          </span>
          <span className="block truncate text-sm text-ink-muted">
            {routineId ? (routine?.name ?? t('plans.missingRoutine')) : t('planWeek.rest')}
          </span>
        </span>
        <span className="flex items-center gap-2 text-xs text-ink-muted">
          {routine ? (
            <span className="tabular-nums">
              {t('plans.exerciseCount', { count: routineExerciseCount(routine) })} ·{' '}
              {formatEstimate(routineEstimatedSeconds(routine))}
            </span>
          ) : null}
          <Chevron open={open} />
        </span>
      </button>

      {open ? (
        <div id={panelId} className="flex flex-col gap-3 border-t border-line bg-surface px-4 py-4">
          {routine ? (
            <>
              <RoutineStats routine={routine} />
              {routine.blocks.map((block) => (
                <RoutineBlockSummary key={block.id} block={block} />
              ))}
              <div className="flex flex-wrap gap-2">
                {plan.status === 'active' ? (
                  <Link
                    to={
                      weekIndex !== null && date !== null && date >= plan.startDate
                        ? `/workout/${routine.id}?plan=${plan.id}&week=${weekIndex}&weekday=${weekday}`
                        : `/workout/${routine.id}`
                    }
                    className={compactPrimaryButton}
                  >
                    {t('routines.start')}
                  </Link>
                ) : null}
                <Link to={`/routines/${routine.id}`} className={compactButton}>
                  {t('plans.openRoutine')}
                </Link>
                <Link to={`/routines/${routine.id}/edit`} className={compactButton}>
                  {t('routines.edit')}
                </Link>
              </div>
            </>
          ) : routineId ? (
            <>
              <p className="text-sm text-ink-muted">{t('plans.missingRoutineBody')}</p>
              <Link to={`/plans/${plan.id}/edit`} className={`${compactButton} self-start`}>
                {t('plans.edit')}
              </Link>
            </>
          ) : (
            <p className="text-sm text-ink-muted">{t('plans.restDayBody')}</p>
          )}
        </div>
      ) : null}
    </li>
  )
}

/** The plan's weekly pattern, expandable down to every block and exercise. */
export function PlanSchedule({ plan, today }: { plan: TrainingPlan; today: string }) {
  const { t } = useTranslation()
  const weekIndex = planWeekIndex(plan, today)
  const todayWeekday = isoWeekday(today)

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{t('plans.scheduleHeading')}</h2>
        <p className="mt-1 text-sm text-ink-muted">{t('plans.scheduleHint')}</p>
      </div>
      <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised">
        {WEEKDAYS.map((weekday) => {
          const slotDate = weekIndex === null ? null : planSlotDate(plan, weekIndex, weekday)
          const date = slotDate !== null && slotDate >= plan.startDate ? slotDate : null

          return (
            <PlanDayRow
              key={weekday}
              plan={plan}
              weekIndex={weekIndex}
              weekday={weekday}
              date={date}
              isToday={weekday === todayWeekday && weekIndex !== null}
            />
          )
        })}
      </ul>
    </section>
  )
}
