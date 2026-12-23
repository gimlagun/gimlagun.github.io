import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PlanCard } from '@/components/PlanCard'
import { PlanDisclaimer } from '@/components/PlanDisclaimer'
import { usePlans } from '@/hooks/usePlans'
import { useToday } from '@/hooks/useToday'
import { loadSessions } from '@/lib/routines'
import { primaryButton, secondaryButton } from '@/lib/styles'

export function PlansPage() {
  const { t } = useTranslation()
  const { plans } = usePlans()
  const [sessions] = useState(loadSessions)
  const today = useToday()

  const active = plans.filter((plan) => plan.status === 'active')
  const archived = plans.filter((plan) => plan.status === 'archived')

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('plans.title')}</h1>
          <p className="mt-2 text-ink-muted">{t('plans.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/plans/import" className={primaryButton}>
            {t('plans.import')}
          </Link>
          <Link to="/plans/new" className={secondaryButton}>
            {t('plans.new')}
          </Link>
        </div>
      </header>

      {plans.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-line bg-surface-raised px-6 py-12 text-center">
          <h2 className="text-lg font-semibold">{t('plans.emptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{t('plans.emptyBody')}</p>
          <Link to="/plans/import" className={`${primaryButton} mt-6`}>
            {t('plans.import')}
          </Link>
        </section>
      ) : (
        <>
          {active.length > 0 ? (
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold tracking-tight">{t('plans.activeHeading')}</h2>
              <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {active.map((plan) => (
                  <li key={plan.id}>
                    <PlanCard plan={plan} sessions={sessions} today={today} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {archived.length > 0 ? (
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-semibold tracking-tight">{t('plans.archivedHeading')}</h2>
              <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {archived.map((plan) => (
                  <li key={plan.id}>
                    <PlanCard plan={plan} sessions={sessions} today={today} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}

      <PlanDisclaimer />
    </div>
  )
}
