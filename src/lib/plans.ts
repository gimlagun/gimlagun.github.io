import { readValidatedList } from './persistence'
import { removeStored, writeJson } from './storage'
import { isTrainingPlan } from './validators'
import type { GeneratorOptions } from './planGenerator'

export type PlanDay = {
  /** ISO weekday: 1 = Monday ... 7 = Sunday. At most one entry per weekday. */
  weekday: number
  /** null = explicit rest day; a weekday without an entry is rest too. */
  routineId: string | null
}

export type PlanStatus = 'active' | 'archived'

/** The weekly pattern that applied to every date before `until` (a local date key). */
export type PlanDayChange = { until: string; days: PlanDay[] }

/** The answers and seed a generated plan came from, for Refresh. */
export type PlanGeneratorConfig = {
  options: GeneratorOptions
  seed: number
  /** True when the routines were generated, false for a ready-made plan. Missing on older plans. */
  custom?: boolean
}

/** An ongoing weekly pattern: it repeats every week until the plan is archived. */
export type TrainingPlan = {
  id: string
  name: string
  description: string
  /** Local date key, YYYY-MM-DD. */
  startDate: string
  days: PlanDay[]
  status: PlanStatus
  /** Local date key of archiving; adherence stops there. Missing on older plans. */
  archivedAt?: string | null
  /** Earlier patterns, oldest first, so that editing the days never rewrites the past. */
  dayHistory?: PlanDayChange[]
  /** Set when the plan came from the generator, so it can be refreshed. */
  generator: PlanGeneratorConfig | null
  createdAt: string
  updatedAt: string
}

export type TrainingPlanInput = Pick<
  TrainingPlan,
  'name' | 'description' | 'startDate' | 'days'
> & {
  generator?: PlanGeneratorConfig | null
}

const PLANS_KEY = 'plans'

export function loadPlans(): TrainingPlan[] {
  return readValidatedList(PLANS_KEY, isTrainingPlan)
}

export function savePlans(plans: TrainingPlan[]): boolean {
  return writeJson(PLANS_KEY, plans)
}

/** The plans with a day that uses the routine. */
export function plansUsingRoutine(plans: TrainingPlan[], routineId: string): TrainingPlan[] {
  return plans.filter((plan) => plan.days.some((day) => day.routineId === routineId))
}

export function clearPlans(): void {
  removeStored(PLANS_KEY)
}
