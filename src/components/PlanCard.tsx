import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useRoutines } from '@/hooks/useRoutines'
import { planCounts, planQueue } from '@/lib/planOrder'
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
  const next = planQueue(plan, sessions)
    .map(({ routineId }) => getRoutine(routineId))
    .find((routine) => routine !== undefined)

  return (
    <article className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
      <h3 className="text-heading font-semibold tracking-tight">
        <Link to={`/plans/${plan.id}`} className="underline-offset-4 hover:underline">
          {plan.name}
        </Link>
      </h3>

      {plan.description ? <p className="text-reading text-ink-muted">{plan.description}</p> : null}

      <p className="text-detail font-medium">
        {t('plans.timesPerWeek', { count: plan.timesPerWeek })} ·{' '}
        {t('plans.sessionsDone', { count: planCounts(plan, sessions, today).done })}
      </p>

      {next ? (
        <p className="text-reading">
          {t('plans.nextUp')}: {next.name}
        </p>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Link to={`/plans/${plan.id}`} className={secondaryButton}>
          {t('plans.open')}
        </Link>
      </div>
    </article>
  )
}
