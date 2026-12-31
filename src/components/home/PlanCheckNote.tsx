import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { usePlanCheck } from '@/hooks/usePlanCheck'
import type { TrainingPlan } from '@/lib/plans'
import { compactButton } from '@/lib/styles'

/** A quiet line under the next workout while the plan's check has something to do. */
export function PlanCheckNote({ plan }: { plan: TrainingPlan }) {
  const { t } = useTranslation()
  const { state, decline } = usePlanCheck(plan)

  if (!state?.remind) {
    return null
  }

  return (
    <aside
      aria-label={t('plans.check.label')}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-raised px-4 py-3 text-detail"
    >
      <p>
        {state.step === 'offer'
          ? t('plans.check.homeOffer')
          : t(state.step === 'first' ? 'plans.check.homeFirst' : 'plans.check.homeSecond', {
              test: t(`plans.check.tests.${state.test}`),
            })}
      </p>
      <div className="flex items-center gap-2">
        <Link to={`/plans/${plan.id}`} className={compactButton}>
          {t('plans.check.see')}
        </Link>
        <button type="button" onClick={decline} className={compactButton}>
          {t('plans.check.no')}
        </button>
      </div>
    </aside>
  )
}
