import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { localizedText } from '@/data/exercises'
import { libraryPlanRoutines } from '@/data/libraryPlans'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { countsForPlan, planQueue } from '@/lib/planOrder'
import {
  libraryPlanConfig,
  libraryPlanTimes,
  planOfferFor,
  routinesForLibraryPlan,
} from '@/lib/planOffer'
import type { TrainingPlan } from '@/lib/plans'
import { loadSessions, type Routine } from '@/lib/routines'
import { compactPrimaryButton, secondaryButton } from '@/lib/styles'
import { suggestionPreferences } from '@/lib/suggestions'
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
      <div role="status" className="flex max-w-md flex-col items-center gap-3">
        <p className="text-sm font-medium">{currentPlan.name}</p>
        {next ? (
          <p className="text-sm text-ink-muted">
            {t('plans.nextUp')}: {next.name}
          </p>
        ) : null}
        <Link to={`/plans/${currentPlan.id}`} className={secondaryButton}>
          {t('plans.open')}
        </Link>
      </div>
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
        description: localizedText(plan.description, language),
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
      className="flex w-full max-w-md flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 text-left"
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
        <button type="button" onClick={follow} className={`${compactPrimaryButton} self-start`}>
          {t('plans.offer.follow', { plan: name })}
        </button>
      ) : (
        <Link to="/plans/generate" className={`${compactPrimaryButton} self-start`}>
          {t('plans.offer.make')}
        </Link>
      )}
    </section>
  )
}
