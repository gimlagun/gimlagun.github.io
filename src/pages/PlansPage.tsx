import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { PlanCard } from '@/components/PlanCard'
import { PlanDisclaimer } from '@/components/PlanDisclaimer'
import { localizedText } from '@/data/exercises'
import { libraryPlans } from '@/data/libraryPlans'
import { usePlans } from '@/hooks/usePlans'
import { useToday } from '@/hooks/useToday'
import { loadSessions } from '@/lib/routines'
import { primaryButton, secondaryButton } from '@/lib/styles'

export function PlansPage() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { plans } = usePlans()
  const [sessions] = useState(loadSessions)
  const today = useToday()
  const { hash } = useLocation()
  const readyMadeRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (hash === '#ready-made-plans') {
      readyMadeRef.current?.scrollIntoView()
      readyMadeRef.current?.focus({ preventScroll: true })
    }
  }, [hash])

  const active = plans.filter((plan) => plan.status === 'active')
  const archived = plans.filter((plan) => plan.status === 'archived')

  return (
    <div className="flex flex-col gap-8 pb-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('plans.title')}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/plans/new" className={primaryButton}>
            {t('plans.new')}
          </Link>
          <Link to="/plans/import" className={secondaryButton}>
            {t('plans.import')}
          </Link>
        </div>
      </header>

      {plans.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-line bg-surface-raised px-6 py-12 text-center">
          <h2 className="text-lg font-semibold">{t('plans.emptyTitle')}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{t('plans.emptyBody')}</p>
          <Link to="/plans/new" className={`${primaryButton} mt-6`}>
            {t('plans.new')}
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

      <section
        id="ready-made-plans"
        aria-labelledby="ready-made-plans-heading"
        className="flex flex-col gap-4"
      >
        <h2
          id="ready-made-plans-heading"
          ref={readyMadeRef}
          tabIndex={-1}
          className="scroll-mt-24 text-xl font-semibold tracking-tight sm:text-2xl"
        >
          {t('plans.readyMadeTitle')}
        </h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {libraryPlans.map((plan) => (
            <li key={plan.id}>
              <article className="flex h-full flex-col gap-2 rounded-2xl border border-line bg-surface-raised p-5">
                <h3 className="text-lg font-semibold tracking-tight">
                  <Link
                    to={`/plans/library/${plan.id}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {localizedText(plan.name, language)}
                  </Link>
                </h3>
                <p className="text-sm text-ink-muted">
                  {localizedText(plan.description, language)}
                </p>
                <p className="mt-auto text-xs font-medium text-ink-muted">
                  {plan.goals.map((goal) => t(`planGenerator.goals.${goal}`)).join(' · ')} ·{' '}
                  {t('plans.readyMadeDays', { days: plan.dayCounts.join('/') })}
                </p>
              </article>
            </li>
          ))}
        </ul>
      </section>

      <PlanDisclaimer />
    </div>
  )
}
