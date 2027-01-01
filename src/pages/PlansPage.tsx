import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PlanCard } from '@/components/PlanCard'
import { PlanDisclaimer } from '@/components/PlanDisclaimer'
import { ReadyMadePlans } from '@/components/ReadyMadePlans'
import { usePlans } from '@/hooks/usePlans'
import { useSessions } from '@/hooks/useSessions'
import { useToday } from '@/hooks/useToday'
import { primaryButton } from '@/lib/styles'

export function PlansPage() {
  const { t } = useTranslation()
  const { plans, currentPlan } = usePlans()
  const sessions = useSessions()
  const today = useToday()

  const groups = [
    { id: 'current', plans: currentPlan ? [currentPlan] : [] },
    { id: 'waiting', plans: plans.filter((plan) => plan.id !== currentPlan?.id) },
  ] as const

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-title font-semibold tracking-tight">{t('plans.title')}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/plans/generate" className={primaryButton}>
            {t('plans.new')}
          </Link>
        </div>
      </header>

      {plans.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-line bg-surface-raised px-6 py-12 text-center">
          <h2 className="text-heading font-semibold">{t('plans.emptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-reading text-ink-muted">
            {t('plans.emptyBody')}
          </p>
          <Link to="/plans/generate" className={`${primaryButton} mt-6`}>
            {t('plans.new')}
          </Link>
        </section>
      ) : (
        groups.map((group) =>
          group.plans.length > 0 ? (
            <section key={group.id} className="flex flex-col gap-3">
              <h2 className="text-heading font-semibold tracking-tight">
                {t(`plans.${group.id}Heading`)}
              </h2>
              <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {group.plans.map((plan) => (
                  <li key={plan.id}>
                    <PlanCard plan={plan} sessions={sessions} today={today} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null,
        )
      )}

      <ReadyMadePlans />

      <PlanDisclaimer />
    </div>
  )
}
