import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BackLink } from '@/components/BackLink'
import { PlanDisclaimer } from '@/components/PlanDisclaimer'
import { PlanSchedule } from '@/components/PlanSchedule'
import { PlanWeekStrip } from '@/components/PlanWeekStrip'
import { PlanTodayRow } from '@/components/TodayPlanCard'
import { usePlans } from '@/hooks/usePlans'
import { useSessions } from '@/hooks/useSessions'
import { useToday } from '@/hooks/useToday'
import { formatDateKey } from '@/lib/locale'
import { planAdherence, planEndDay, planWeekIndex } from '@/lib/planProgress'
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
  const sessions = useSessions()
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

  const active = plan.status === 'active'
  const weekIndex = planWeekIndex(plan, planEndDay(plan, today))
  const adherence = planAdherence(plan, sessions, today)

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
        <BackLink to="/plans">{t('plans.backToPlans')}</BackLink>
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
            })}
          </p>
        </div>
      </header>

      {active ? (
        <section
          aria-labelledby="plan-today-heading"
          className="rounded-2xl border border-line bg-surface-raised px-5 py-3"
        >
          <h2 id="plan-today-heading" className="pt-2 text-lg font-semibold tracking-tight">
            {t('plans.todayTitle')}
          </h2>
          <ul>
            <PlanTodayRow plan={plan} sessions={sessions} today={today} onPlanPage />
          </ul>
        </section>
      ) : null}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={t('plans.weekLabel')} value={weekIndex === null ? '–' : String(weekIndex)} />
        <Stat label={t('plans.plannedLabel')} value={String(adherence.planned)} />
        <Stat label={t('plans.doneLabel')} value={String(adherence.done)} />
        <Stat label={t('plans.adherenceLabel')} value={`${Math.round(adherence.rate * 100)}%`} />
      </dl>

      {active ? (
        <section className="flex flex-col gap-3">
          {/* Phones merge this week into the schedule below. */}
          <div className="hidden flex-wrap items-baseline justify-between gap-2 sm:flex">
            <h2 className="text-xl font-semibold tracking-tight">{t('plans.thisWeek')}</h2>
            {weekIndex !== null ? (
              <span className="text-sm text-ink-muted">
                {t('plans.weekOpen', { week: weekIndex })}
              </span>
            ) : null}
          </div>
          <PlanWeekStrip plan={plan} sessions={sessions} today={today} />
        </section>
      ) : null}

      <PlanSchedule plan={plan} sessions={sessions} today={today} />

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-6">
        <Link to={`/plans/${plan.id}/edit`} className={secondaryButton}>
          {t('plans.edit')}
        </Link>
        {plan.generator ? (
          <Link to={`/plans/${plan.id}/refresh`} className={secondaryButton}>
            {t('plans.refreshExercises')}
          </Link>
        ) : null}
        <Link to={`/plans/import?change=${plan.id}`} className={secondaryButton}>
          {t('plans.changeWithAi')}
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

      <PlanDisclaimer />
    </div>
  )
}
