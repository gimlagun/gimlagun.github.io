import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useToday } from '@/hooks/useToday'
import { formatDateKey } from '@/lib/locale'
import {
  isoWeekday,
  planNextSlot,
  planTodaySlot,
  planWeek,
  planWeekIndex,
} from '@/lib/planProgress'
import type { TrainingPlan } from '@/lib/plans'
import { loadSessions, type WorkoutSession } from '@/lib/routines'
import { primaryButton, secondaryButton } from '@/lib/styles'

function TodayPlanRow({
  plan,
  sessions,
  today,
}: {
  plan: TrainingPlan
  sessions: WorkoutSession[]
  today: string
}) {
  const { t } = useTranslation()
  const { getRoutine } = useRoutines()
  const weekIndex = planWeekIndex(plan, today)
  const week = planWeek(plan, sessions, today)
  const slot = week.find((entry) => entry.weekday === isoWeekday(today))
  const next = planNextSlot(plan, sessions, today)
  const nextRoutineId = next
    ? (plan.days.find((day) => day.weekday === next.weekday)?.routineId ?? null)
    : null
  const nextRoutine = nextRoutineId ? getRoutine(nextRoutineId) : undefined
  const todaysRoutine = slot?.routineId ? getRoutine(slot.routineId) : undefined

  let detail: string
  if (weekIndex === null) {
    detail = t('plans.startsOn', {
      date: formatDateKey(plan.startDate, { dateStyle: 'medium' }),
    })
  } else if (slot?.state === 'done') {
    detail = t('plans.doneToday')
  } else if (slot?.state === 'today' && todaysRoutine) {
    detail = t('plans.weekAndRoutine', { week: weekIndex, routine: todaysRoutine.name })
  } else if (slot?.state === 'today') {
    detail = slot.routineId ? t('plans.missingRoutine') : t('plans.restToday')
  } else {
    detail = t('plans.weekOpen', { week: weekIndex })
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate font-medium">{plan.name}</p>
        <p className="text-xs text-ink-muted">
          {detail}
          {next && nextRoutine
            ? ` · ${t('plans.nextUp')}: ${t(`planWeek.weekdays.${next.weekday}`)}`
            : ''}
        </p>
      </div>
      {slot?.state === 'today' && todaysRoutine && weekIndex !== null ? (
        <Link
          to={`/workout/${todaysRoutine.id}?plan=${plan.id}&week=${weekIndex}&weekday=${slot.weekday}`}
          className={primaryButton}
        >
          {t('routines.start')}
        </Link>
      ) : (
        <Link to={`/plans/${plan.id}`} className={secondaryButton}>
          {t('plans.open')}
        </Link>
      )}
    </li>
  )
}

/** Today's plan workouts, one row per active plan with a routine today, above the routine list. */
export function TodayPlanCard() {
  const { t } = useTranslation()
  const { activePlans } = usePlans()
  const [sessions] = useState(loadSessions)
  const today = useToday()

  const plansToday = activePlans.filter(
    (plan) => planTodaySlot(plan, sessions, today) !== null,
  )

  if (plansToday.length === 0) {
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
        {plansToday.map((plan) => (
          <TodayPlanRow key={plan.id} plan={plan} sessions={sessions} today={today} />
        ))}
      </ul>
    </section>
  )
}
