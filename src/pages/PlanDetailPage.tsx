import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PlanWeekStrip } from '@/components/PlanWeekStrip'
import { RoutineStats } from '@/components/RoutineStats'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useToday } from '@/hooks/useToday'
import { formatDateKey } from '@/lib/locale'
import { planAdherence, planIsFinished, planNextSlot, planWeekIndex } from '@/lib/planProgress'
import { loadSessions } from '@/lib/routines'
import { dangerButton, primaryButton, secondaryButton } from '@/lib/styles'

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-raised p-4">
      <dt className="text-xs font-medium text-ink-muted">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

export function PlanDetailPage() {
  const { t } = useTranslation()
  const { planId } = useParams()
  const navigate = useNavigate()
  const { getPlan, deletePlan, archivePlan, restorePlan } = usePlans()
  const { getRoutine } = useRoutines()
  const [sessions] = useState(loadSessions)
  const today = useToday()

  const plan = planId ? getPlan(planId) : undefined

  if (!plan) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('plans.notFound')}</h1>
        <Link to="/plans" className={primaryButton}>
          {t('plans.backToPlans')}
        </Link>
      </div>
    )
  }

  const weekIndex = planWeekIndex(plan, today)
  const adherence = planAdherence(plan, sessions, today)
  const next = planNextSlot(plan, sessions, today)
  const nextRoutineId = next
    ? plan.days.find((day) => day.weekday === next.weekday)?.routineId
    : null
  const nextRoutine = nextRoutineId ? getRoutine(nextRoutineId) : undefined
  const routineIds = [...new Set(plan.days.map((day) => day.routineId))].filter(
    (id): id is string => id !== null,
  )

  function handleDelete() {
    if (!plan || !window.confirm(t('plans.deleteConfirm'))) {
      return
    }

    deletePlan(plan.id)
    navigate('/plans')
  }

  return (
    <div className="flex max-w-4xl flex-col gap-8 pb-6">
      <header className="flex flex-col gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{plan.name}</h1>
            <span className="rounded-full border border-line px-2.5 py-0.5 text-xs font-medium text-ink-muted">
              {plan.status === 'active' ? t('plans.statusActive') : t('plans.statusArchived')}
            </span>
          </div>
          {plan.description ? <p className="mt-2 text-ink-muted">{plan.description}</p> : null}
          <p className="mt-2 text-xs font-medium text-ink-muted">
            {t('plans.startsOnShort', {
              date: formatDateKey(plan.startDate, { dateStyle: 'medium' }),
            })}{' '}
            ·{' '}
            {plan.weeks === null
              ? t('plans.repeatsForever')
              : t('plans.weeksCount', { count: plan.weeks })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/plans/${plan.id}/edit`} className={primaryButton}>
            {t('plans.edit')}
          </Link>
          {plan.status === 'active' ? (
            <button type="button" onClick={() => archivePlan(plan.id)} className={secondaryButton}>
              {t('plans.archive')}
            </button>
          ) : (
            <button type="button" onClick={() => restorePlan(plan.id)} className={secondaryButton}>
              {t('plans.restore')}
            </button>
          )}
          <button type="button" onClick={handleDelete} className={`${dangerButton} ml-auto`}>
            {t('plans.delete')}
          </button>
        </div>
      </header>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={t('plans.weekLabel')} value={weekIndex === null ? '–' : String(weekIndex)} />
        <Stat label={t('plans.plannedLabel')} value={String(adherence.planned)} />
        <Stat label={t('plans.doneLabel')} value={String(adherence.done)} />
        <Stat label={t('plans.adherenceLabel')} value={`${Math.round(adherence.rate * 100)}%`} />
      </dl>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold tracking-tight">{t('plans.thisWeek')}</h2>
          {weekIndex !== null ? (
            <span className="text-sm text-ink-muted">
              {t('plans.weekOpen', { week: weekIndex })}
            </span>
          ) : null}
        </div>
        {planIsFinished(plan, today) ? (
          <p className="text-sm text-ink-muted">{t('plans.finishedBody')}</p>
        ) : null}
        <PlanWeekStrip plan={plan} sessions={sessions} today={today} />
        {next && nextRoutine ? (
          <p className="text-sm text-ink-muted">
            {t('plans.nextUp')}: {t(`planWeek.weekdays.${next.weekday}`)} · {nextRoutine.name}
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{t('plans.routinesHeading')}</h2>
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised">
          {routineIds.map((routineId) => {
            const routine = getRoutine(routineId)

            return (
              <li
                key={routineId}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-4"
              >
                {routine ? (
                  <>
                    <div className="min-w-0">
                      <Link
                        to={`/routines/${routine.id}`}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {routine.name}
                      </Link>
                      <RoutineStats routine={routine} />
                    </div>
                    <Link to={`/routines/${routine.id}/edit`} className={secondaryButton}>
                      {t('routines.edit')}
                    </Link>
                  </>
                ) : (
                  <p className="text-sm text-ink-muted">{t('plans.missingRoutineBody')}</p>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
