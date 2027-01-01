import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BackLink } from '@/components/BackLink'
import { PlanCalendar } from '@/components/PlanCalendar'
import { PlanCheckCard } from '@/components/PlanCheckCard'
import { PlanDisclaimer } from '@/components/PlanDisclaimer'
import { PlanRoutines } from '@/components/PlanRoutines'
import { PlanNextCard } from '@/components/home/PlanNextCard'
import { useConfirm } from '@/hooks/useConfirm'
import { usePlans } from '@/hooks/usePlans'
import { useSessions } from '@/hooks/useSessions'
import { useToday } from '@/hooks/useToday'
import { planCounts } from '@/lib/planOrder'
import { dangerButton, primaryButton, secondaryButton } from '@/lib/styles'

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-raised p-4">
      <dt className="text-detail font-medium text-ink-muted">{label}</dt>
      <dd className="mt-1 text-heading font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

export function PlanDetailPage() {
  const { t } = useTranslation()
  const { ask, confirmDialog } = useConfirm()
  const { planId } = useParams()
  const navigate = useNavigate()
  const { getPlan, currentPlan, deletePlan, choosePlan } = usePlans()
  const sessions = useSessions()
  const today = useToday()

  const plan = planId ? getPlan(planId) : undefined

  if (!plan) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-title font-semibold">{t('plans.notFound')}</h1>
        <Link to="/plans" className={primaryButton}>
          {t('plans.backToPlans')}
        </Link>
      </div>
    )
  }

  const current = plan.id === currentPlan?.id
  const { done, thisWeek } = planCounts(plan, sessions, today)

  function handleDelete() {
    if (!plan) {
      return
    }

    ask({
      message: t('plans.deleteConfirm'),
      confirm: t('plans.delete'),
      keep: t('common.keepIt'),
      onConfirm: () => {
        deletePlan(plan.id)
        navigate('/plans')
      },
    })
  }

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-col gap-4">
        <BackLink to="/plans">{t('plans.backToPlans')}</BackLink>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-title font-semibold tracking-tight">{plan.name}</h1>
            <span className="rounded-full border border-line px-2.5 py-0.5 text-detail font-medium text-ink-muted">
              {current ? t('plans.statusCurrent') : t('plans.statusWaiting')}
            </span>
          </div>
          {plan.description ? <p className="mt-2 text-ink-muted">{plan.description}</p> : null}
          <p className="mt-2 text-detail font-medium">
            {t('plans.timesPerWeek', { count: plan.timesPerWeek })}
          </p>
        </div>
      </header>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-col gap-8 lg:flex-[3]">
          {current ? (
            <PlanNextCard plan={plan} onPlanPage />
          ) : (
            <div className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-surface-raised p-5">
              <p className="text-reading text-ink-muted">{t('plans.waitingBody')}</p>
              <button type="button" onClick={() => choosePlan(plan.id)} className={primaryButton}>
                {t('plans.use')}
              </button>
            </div>
          )}

          <PlanRoutines plan={plan} current={current} sessions={sessions} today={today} />
        </div>

        <div className="flex min-w-0 flex-col gap-8 lg:flex-[2]">
          <dl className="grid grid-cols-2 gap-3">
            <Stat label={t('plans.doneLabel')} value={String(done)} />
            <Stat label={t('plans.thisWeek')} value={String(thisWeek)} />
          </dl>

          <PlanCheckCard key={plan.id} plan={plan} current={current} />

          {current ? <PlanCalendar key={`calendar-${plan.id}`} plan={plan} /> : null}
        </div>
      </div>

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
        {current ? (
          <button type="button" onClick={() => choosePlan(null)} className={secondaryButton}>
            {t('plans.stop')}
          </button>
        ) : null}
        <button type="button" onClick={handleDelete} className={`${dangerButton} ml-auto`}>
          {t('plans.delete')}
        </button>
      </div>

      <PlanDisclaimer />
      {confirmDialog}
    </div>
  )
}
