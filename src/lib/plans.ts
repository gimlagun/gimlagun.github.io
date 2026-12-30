import { readValidatedList } from './persistence'
import { removeStored, writeJson } from './storage'
import { isTrainingPlan } from './validators'
import type { PlanCheck } from './planCheck'
import type { GeneratorOptions } from './planGenerator'

/** The answers and seed a generated plan came from, for Refresh. */
export type PlanGeneratorConfig = {
  options: GeneratorOptions
  seed: number
  /** True when the routines were generated, false for a ready-made plan. */
  custom?: boolean
}

/**
 * What a plan was asked for, so a change starts from it. The user's own words, the goal and the
 * notes, are left out: plans travel in backups and sync, and those may hold health details.
 */
export type PlanAnswers = Pick<
  GeneratorOptions,
  'experience' | 'sessionMinutes' | 'equipment' | 'easeOn'
>

/** Routines that take turns, in order. It has no dates: the next one waits (`planOrder.ts`). */
export type TrainingPlan = {
  id: string
  name: string
  description: string
  /** Each routine once. The order only decides among those never done. */
  routineIds: string[]
  /** How often to train, from 1 to 7. A guide for the home, never a count of what is missing. */
  timesPerWeek: number
  /**
   * Routines that each routine took the place of in this plan, such as the original of a copy:
   * their workouts count as its own, so that it does not come up as never done.
   */
  replaced?: Record<string, string[]>
  /** When it became the current plan, or null while it waits (`currentPlan`). */
  currentSince: string | null
  /** Set when the plan came from the generator, so it can be refreshed. */
  generator: PlanGeneratorConfig | null
  /** The answers behind a plan made with AI; generated plans keep theirs in `generator`. */
  answers?: PlanAnswers | null
  /** The check chosen to see how the plan goes. Null after a no, missing while not answered. */
  check?: PlanCheck | null
  createdAt: string
  updatedAt: string
}

export type TrainingPlanInput = Pick<
  TrainingPlan,
  'name' | 'description' | 'routineIds' | 'timesPerWeek' | 'replaced'
> & {
  generator?: PlanGeneratorConfig | null
  answers?: PlanAnswers | null
  check?: PlanCheck | null
}

const PLANS_KEY = 'plans'

export function loadPlans(): TrainingPlan[] {
  return readValidatedList(PLANS_KEY, isTrainingPlan)
}

export function savePlans(plans: TrainingPlan[]): boolean {
  return writeJson(PLANS_KEY, plans)
}

/** The one plan in use. Two devices may each have chosen one before a sync: the latest wins. */
export function currentPlan(plans: readonly TrainingPlan[]): TrainingPlan | null {
  return plans.reduce<TrainingPlan | null>(
    (latest, plan) =>
      plan.currentSince !== null && plan.currentSince > (latest?.currentSince ?? '')
        ? plan
        : latest,
    null,
  )
}

/** The plans that have the routine. */
export function plansUsingRoutine(plans: TrainingPlan[], routineId: string): TrainingPlan[] {
  return plans.filter((plan) => plan.routineIds.includes(routineId))
}

/** The plan with another routine in the place of one of its own, whose workouts still count. */
export function withRoutineReplaced(
  plan: Pick<TrainingPlan, 'routineIds' | 'replaced'>,
  from: string,
  to: string,
): Pick<TrainingPlan, 'routineIds' | 'replaced'> {
  const { [from]: earlier = [], ...others } = plan.replaced ?? {}

  return {
    routineIds: plan.routineIds.map((id) => (id === from ? to : id)),
    replaced: { ...others, [to]: [...earlier, from] },
  }
}

export function clearPlans(): void {
  removeStored(PLANS_KEY)
}
