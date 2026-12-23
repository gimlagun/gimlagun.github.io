import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useToday } from '@/hooks/useToday'
import { formatDateKey } from '@/lib/locale'
import { planMissedSlot, planNextSlot, planTodaySlot, planWeekIndex } from '@/lib/planProgress'
import type { TrainingPlan } from '@/lib/plans'
import { loadSessions, type WorkoutSession } from '@/lib/routines'
import { compactButton, primaryButton, secondaryButton } from '@/lib/styles'

function workoutPath(
  plan: TrainingPlan,
  routineId: string,
  weekIndex: number,
  weekday: number,
): string {
  return `/workout/${routineId}?plan=${plan.id}&week=${weekIndex}&weekday=${weekday}`
}

/**
 * Where an active plan stands today: what to start, or why there is nothing to,
 * plus the last planned workout when it was missed. On the plan's own page the
 * plan name and the link to it are left out.
 */
export function PlanTodayRow({
  plan,
  sessions,
  today,
  onPlanPage = false,
}: {
  plan: TrainingPlan
  sessions: WorkoutSession[]
  today: string
  onPlanPage?: boolean
}) {
  const { t } = useTranslation()
  const { getRoutine } = useRoutines()
  const weekIndex = planWeekIndex(plan, today)
  const slot = planTodaySlot(plan, sessions, today)
  const routine = slot?.routineId ? getRoutine(slot.routineId) : undefined
  const pending = slot?.state === 'today'
  const next = pending || weekIndex === null ? null : planNextSlot(plan, sessions, today)
  const nextRoutine = next ? getRoutine(next.routineId) : undefined
  const missed = planMissedSlot(plan, sessions, today)
  const missedRoutine = missed ? getRoutine(missed.routineId) : undefined

  let detail: string
  if (weekIndex === null) {
    detail = t('plans.startsOn', {
      date: formatDateKey(plan.startDate, { dateStyle: 'medium' }),
    })
  } else if (slot?.state === 'done') {
    detail = t('plans.doneToday')
  } else if (pending) {
    detail = routine
      ? t('plans.weekAndRoutine', { week: weekIndex, routine: routine.name })
      : t('plans.missingRoutine')
  } else {
    detail = t('plans.restToday')
  }

  if (next && nextRoutine) {
    detail += ` · ${t('plans.nextOn', {
      weekday: t(`planWeek.weekdays.${next.weekday}`),
      routine: nextRoutine.name,
    })}`
  }

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          {onPlanPage ? null : <p className="truncate font-medium">{plan.name}</p>}
          <p className={onPlanPage ? 'text-sm' : 'text-xs text-ink-muted'}>{detail}</p>
        </div>
        {pending && routine && weekIndex !== null ? (
          <Link
            to={workoutPath(plan, routine.id, weekIndex, slot.weekday)}
            className={primaryButton}
          >
            {t('routines.start')}
          </Link>
        ) : onPlanPage ? null : (
          <Link to={`/plans/${plan.id}`} className={secondaryButton}>
            {t('plans.open')}
          </Link>
        )}
      </div>
      {missed && missedRoutine ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 text-xs text-ink-muted">
            {t('plans.missedOn', {
              weekday: t(`planWeek.weekdays.${missed.weekday}`),
              routine: missedRoutine.name,
            })}
          </p>
          <Link
            to={workoutPath(plan, missedRoutine.id, missed.weekIndex, missed.weekday)}
            aria-label={t('plans.startSlot', {
              routine: missedRoutine.name,
              weekday: t(`planWeek.weekdays.${missed.weekday}`),
            })}
            className={compactButton}
          >
            {t('routines.start')}
          </Link>
        </div>
      ) : null}
    </li>
  )
}

/** One row per active plan, above the routine list. */
export function TodayPlanCard() {
  const { t } = useTranslation()
  const { activePlans } = usePlans()
  const [sessions] = useState(loadSessions)
  const today = useToday()

  if (activePlans.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="today-plan-heading"
      className="flex flex-col gap-2 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="today-plan-heading" className="text-lg font-semibold tracking-tight">
          {t('plans.todayTitle')}
        </h2>
        <Link
          to="/plans"
          className="text-sm font-medium text-accent underline-offset-4 hover:underline"
        >
          {t('plans.manage')}
        </Link>
      </div>
      <ul className="flex flex-col divide-y divide-line">
        {activePlans.map((plan) => (
          <PlanTodayRow key={plan.id} plan={plan} sessions={sessions} today={today} />
        ))}
      </ul>
    </section>
  )
}
