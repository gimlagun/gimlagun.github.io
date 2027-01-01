import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { localizedText } from '@/data/exercises'
import { libraryPlanRoutines, libraryPlanText } from '@/data/libraryPlans'
import { RoutineFigure } from '@/components/RoutineFigure'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { formatEstimate } from '@/lib/format'
import { countsForPlan, planQueue } from '@/lib/planOrder'
import {
  libraryPlanConfig,
  libraryPlanTimes,
  planOfferFor,
  routinesForLibraryPlan,
} from '@/lib/planOffer'
import type { TrainingPlan } from '@/lib/plans'
import { loadSessions, type Routine } from '@/lib/routines'
import { compactButton, textLink } from '@/lib/styles'
import { suggestionPreferences } from '@/lib/suggestions'
import { routineEstimate } from '@/lib/timeEstimate'
import { countEvent } from '@/lib/usage'

/**
 * What comes after a workout: the next session of the plan it counts for or, without a plan, one to
 * follow in a tap. The workout just done counts for it already.
 */
export function PlanAfterWorkout({ routine }: { routine: Routine }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { plans, currentPlan, createPlan, choosePlan } = usePlans()
  const { routines, getRoutine, createRoutine } = useRoutines()
  const [sessions] = useState(loadSessions)

  const nextOf = (plan: TrainingPlan) =>
    planQueue(plan, sessions)
      .map(({ routineId }) => getRoutine(routineId))
      .find((item) => item !== undefined)

  if (currentPlan) {
    const next = nextOf(currentPlan)
    return countsForPlan(currentPlan, routine.id) ? (
      <section
        aria-labelledby="plan-next-heading"
        className="flex w-full items-center gap-4 rounded-2xl border border-line bg-surface-raised p-4"
      >
        {next ? <RoutineFigure routine={next} className="size-16" /> : null}
        <div role="status" className="min-w-0">
          <h2 id="plan-next-heading" className="text-detail font-medium text-ink-muted">
            {t('plans.nextUp')}
          </h2>
          {next ? (
            <p className="text-heading font-semibold tracking-tight">
              {next.name}
              <span className="text-detail font-medium tracking-normal whitespace-nowrap tabular-nums">
                {' · '}
                {formatEstimate(routineEstimate(next.blocks))}
              </span>
            </p>
          ) : null}
          <Link to={`/plans/${currentPlan.id}`} className={`${textLink} -mb-2`}>
            {currentPlan.name}
          </Link>
        </div>
      </section>
    ) : null
  }

  const offer = planOfferFor(routine, plans, suggestionPreferences(null))

  function follow() {
    if (offer?.kind === 'saved') {
      choosePlan(offer.plan.id)
    } else if (offer) {
      const { plan } = offer
      const timesPerWeek = libraryPlanTimes(plan)
      createPlan({
        name: localizedText(plan.name, language),
        description: libraryPlanText(plan, language),
        routineIds: routinesForLibraryPlan(plan, routines, language, createRoutine),
        timesPerWeek,
        generator: libraryPlanConfig(plan, timesPerWeek),
      })
      countEvent('plan-library')
    }
  }

  let name = ''
  let nextName: string | undefined
  if (offer?.kind === 'saved') {
    name = offer.plan.name
    nextName = nextOf(offer.plan)?.name
  } else if (offer) {
    name = localizedText(offer.plan.name, language)
    const next = libraryPlanRoutines(offer.plan).find(({ id }) => id !== routine.libraryRoutineId)
    nextName = next && localizedText(next.name, language)
  }

  return (
    <section
      aria-labelledby="plan-offer-heading"
      className="flex w-full flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4"
    >
      <div>
        <h2 id="plan-offer-heading" className="font-medium">
          {nextName ? t('plans.offer.next', { routine: nextName }) : t('plans.offer.title')}
        </h2>
        <p className="text-sm text-ink-muted">
          {offer ? t('plans.offer.body') : t('plans.offer.makeBody')}
        </p>
      </div>
      {offer ? (
        <button type="button" onClick={follow} className={`${compactButton} self-start`}>
          {t('plans.offer.follow', { plan: name })}
        </button>
      ) : (
        <Link to="/plans/generate" className={`${compactButton} self-start`}>
          {t('plans.offer.make')}
        </Link>
      )}
    </section>
  )
}
