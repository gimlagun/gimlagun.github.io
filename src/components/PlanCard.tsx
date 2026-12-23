import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useRoutines } from '@/hooks/useRoutines'
import { planAdherence, planIsFinished, planNextSlot, planWeekIndex } from '@/lib/planProgress'
import type { TrainingPlan } from '@/lib/plans'
import type { WorkoutSession } from '@/lib/routines'
import { secondaryButton } from '@/lib/styles'

export function PlanCard({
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
  const adherence = planAdherence(plan, sessions, today)
  const next = planNextSlot(plan, sessions, today)
  const nextRoutineId = next
    ? plan.days.find((day) => day.weekday === next.weekday)?.routineId
    : null
  const nextRoutine = nextRoutineId ? getRoutine(nextRoutineId) : undefined

  const statusLabel = planIsFinished(plan, today)
    ? t('plans.finished')
    : weekIndex === null
      ? t('plans.notStarted')
      : plan.weeks === null
        ? t('plans.weekOpen', { week: weekIndex })
        : t('plans.week', { week: weekIndex, weeks: plan.weeks })

  return (
    <article className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight">
          <Link to={`/plans/${plan.id}`} className="underline-offset-4 hover:underline">
            {plan.name}
          </Link>
        </h2>
        <span className="rounded-full border border-line px-2.5 py-0.5 text-xs font-medium text-ink-muted">
          {plan.status === 'active' ? t('plans.statusActive') : t('plans.statusArchived')}
        </span>
      </div>

      {plan.description ? <p className="text-sm text-ink-muted">{plan.description}</p> : null}

      <p className="text-xs font-medium text-ink-muted">
        {statusLabel} · {t('plans.adherenceShort', { percent: Math.round(adherence.rate * 100) })}
      </p>

      {next && nextRoutine ? (
        <p className="text-sm">
          {t('plans.nextUp')}: {t(`planWeek.weekdays.${next.weekday}`)} · {nextRoutine.name}
        </p>
      ) : (
        <p className="text-sm text-ink-muted">{t('plans.nothingUpcoming')}</p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Link to={`/plans/${plan.id}`} className={secondaryButton}>
          {t('plans.open')}
        </Link>
      </div>
    </article>
  )
}
