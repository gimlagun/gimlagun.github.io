import { useEffect, useRef } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { PlanCard } from '@/components/PlanCard'
import { PlanDisclaimer } from '@/components/PlanDisclaimer'
import { localizedText } from '@/data/exercises'
import { libraryPlans } from '@/data/libraryPlans'
import { usePlans } from '@/hooks/usePlans'
import { useSessions } from '@/hooks/useSessions'
import { useToday } from '@/hooks/useToday'
import { primaryButton } from '@/lib/styles'

/** "2 to 4" only when every number between them suits the plan: 3 and 6 is "3 or 6". */
function timesAWeek(dayCounts: number[], t: TFunction): string {
  const days = [...dayCounts].sort((a, b) => a - b)
  const min = days[0] ?? 0
  const max = days.at(-1) ?? min

  if (days.length === 1) {
    return t('plans.readyMadeDays', { days: min })
  }
  return days.length > 2 && max - min === days.length - 1
    ? t('plans.readyMadeRange', { min, max })
    : t('plans.readyMadeEither', { days: days.slice(0, -1).join(', '), last: max })
}

export function PlansPage() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { plans, currentPlan } = usePlans()
  const sessions = useSessions()
  const today = useToday()
  const { hash } = useLocation()
  const readyMadeRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (hash === '#ready-made-plans') {
      readyMadeRef.current?.scrollIntoView()
      readyMadeRef.current?.focus({ preventScroll: true })
    }
  }, [hash])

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

      <section
        id="ready-made-plans"
        aria-labelledby="ready-made-plans-heading"
        className="flex flex-col gap-4"
      >
        <h2
          id="ready-made-plans-heading"
          ref={readyMadeRef}
          tabIndex={-1}
          className="scroll-mt-24 text-heading font-semibold tracking-tight"
        >
          {t('plans.readyMadeTitle')}
        </h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {libraryPlans.map((plan) => (
            <li key={plan.id}>
              <article className="flex h-full flex-col gap-2 rounded-2xl border border-line bg-surface-raised p-5">
                <h3 className="text-heading font-semibold tracking-tight">
                  <Link
                    to={`/plans/library/${plan.id}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {localizedText(plan.name, language)}
                  </Link>
                </h3>
                <p className="text-reading text-ink-muted">
                  {localizedText(plan.description, language)}
                </p>
                <p className="mt-auto text-detail font-medium">
                  {plan.goals.map((goal) => t(`planGenerator.goals.${goal}`)).join(' · ')} ·{' '}
                  {timesAWeek(plan.dayCounts, t)}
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
