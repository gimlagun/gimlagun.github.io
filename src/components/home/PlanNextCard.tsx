import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { RoutineFigure } from '@/components/RoutineFigure'
import { useRoutines } from '@/hooks/useRoutines'
import { useSessions } from '@/hooks/useSessions'
import { useToday } from '@/hooks/useToday'
import { daysBetween, localDateKey } from '@/lib/dateKey'
import { formatEstimate } from '@/lib/format'
import { leavesDayBetween, planQueue, restReason } from '@/lib/planOrder'
import type { TrainingPlan } from '@/lib/plans'
import { weeklyMuscleVolume } from '@/lib/planVolume'
import type { Routine } from '@/lib/routines'
import { compactButton, primaryButton, secondaryButton } from '@/lib/styles'
import { routineEstimate } from '@/lib/timeEstimate'

/** The two muscles a routine trains most, to choose at the door. */
function RoutineWork({ routine }: { routine: Routine }) {
  const { t } = useTranslation()
  const names = weeklyMuscleVolume([routine])
    .slice(0, 2)
    .map(({ muscle }) => t(`catalog.muscles.${muscle}`))

  return names.length > 0 ? <> · {names.join(', ')}</> : null
}

/**
 * The next session of a plan, with Start, and the others one tap away. It waits for the user: after
 * enough training Start is only quieter, and nothing is ever late.
 */
export function PlanNextCard({
  plan,
  onPlanPage = false,
}: {
  plan: TrainingPlan
  /** Leaves out the plan's name and the link to it. */
  onPlanPage?: boolean
}) {
  const { t } = useTranslation()
  const { getRoutine } = useRoutines()
  const sessions = useSessions()
  const today = useToday()
  const [choosing, setChoosing] = useState(false)
  const listId = useId()

  const queue = planQueue(plan, sessions).flatMap(({ routineId, lastFinishedAt }) => {
    const routine = getRoutine(routineId)
    return routine ? [{ routine, lastFinishedAt }] : []
  })
  const next = queue[0]
  const others = queue.slice(1)
  const last = sessions.reduce<(typeof sessions)[number] | null>(
    (latest, session) => (session.finishedAt > (latest?.finishedAt ?? '') ? session : latest),
    null,
  )
  const rest = restReason(plan, sessions, today)

  const daysAgo = (finishedAt: string) =>
    t('plans.daysAgo', { count: daysBetween(localDateKey(new Date(finishedAt)), today) })

  return (
    <section
      aria-labelledby="plan-next-heading"
      className="flex flex-col gap-3 rounded-2xl border border-line-strong bg-surface-raised p-5 sm:p-6"
    >
      {onPlanPage ? null : (
        <Link
          to={`/plans/${plan.id}`}
          className="self-start text-detail font-medium text-accent underline-offset-4 hover:underline"
        >
          {plan.name}
        </Link>
      )}
      {next ? (
        <>
          <div className="flex items-start gap-4">
            <RoutineFigure routine={next.routine} />
            <div className="min-w-0">
              <h2 id="plan-next-heading" className="text-detail font-medium text-ink-muted">
                {rest === 'today' && leavesDayBetween(plan)
                  ? t('plans.nextAfterRest')
                  : t('plans.nextUp')}
              </h2>
              <p className="text-heading font-semibold tracking-tight">
                <Link
                  to={`/routines/${next.routine.id}`}
                  className="underline-offset-4 hover:underline"
                >
                  {next.routine.name}
                </Link>
                <span className="text-detail font-medium tracking-normal whitespace-nowrap tabular-nums">
                  {' · '}
                  {formatEstimate(routineEstimate(next.routine.blocks))}
                </span>
              </p>
              {rest ? (
                <p className="mt-1 text-reading">
                  {t(`plans.rest.${rest}`, { count: plan.timesPerWeek })}
                </p>
              ) : null}
              {last ? (
                <p className="mt-1 text-detail text-ink-muted">
                  {t('plans.lastTime', {
                    routine: last.routineName,
                    when: daysAgo(last.finishedAt),
                  })}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/workout/${next.routine.id}`}
              aria-label={t('home.startRoutine', { routine: next.routine.name })}
              className={rest ? secondaryButton : primaryButton}
            >
              {t('routines.start')}
            </Link>
            {others.length > 0 ? (
              <button
                type="button"
                aria-expanded={choosing}
                aria-controls={listId}
                onClick={() => setChoosing((open) => !open)}
                className={compactButton}
              >
                {t('plans.chooseAnother')}
              </button>
            ) : null}
          </div>
          {choosing ? (
            <ul id={listId} className="flex flex-col divide-y divide-line border-t border-line">
              {others.map(({ routine, lastFinishedAt }) => (
                <li key={routine.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{routine.name}</p>
                    <p className="text-detail text-ink-muted">
                      {formatEstimate(routineEstimate(routine.blocks))}
                      <RoutineWork routine={routine} />
                      {' · '}
                      {lastFinishedAt ? daysAgo(lastFinishedAt) : t('home.neverDone')}
                    </p>
                  </div>
                  <Link
                    to={`/workout/${routine.id}`}
                    aria-label={t('home.startRoutine', { routine: routine.name })}
                    className={compactButton}
                  >
                    {t('routines.start')}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <>
          <h2 id="plan-next-heading" className="text-heading font-semibold tracking-tight">
            {t('plans.missingRoutine')}
          </h2>
          <Link to={`/plans/${plan.id}/edit`} className={`${secondaryButton} self-start`}>
            {t('plans.edit')}
          </Link>
        </>
      )}
    </section>
  )
}
