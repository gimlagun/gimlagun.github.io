import { readValidatedList } from './persistence'
import { removeStored, writeJson } from './storage'
import { isTrainingPlan } from './validators'

export type PlanDay = {
  /** ISO weekday: 1 = Monday ... 7 = Sunday. At most one entry per weekday. */
  weekday: number
  /** null = explicit rest day; a weekday without an entry is rest too. */
  routineId: string | null
}

export type PlanStatus = 'active' | 'archived'

/** An ongoing weekly pattern: it repeats every week until the plan is archived. */
export type TrainingPlan = {
  id: string
  name: string
  description: string
  /** Local date key, YYYY-MM-DD. */
  startDate: string
  days: PlanDay[]
  status: PlanStatus
  createdAt: string
  updatedAt: string
}

export type TrainingPlanInput = Pick<TrainingPlan, 'name' | 'description' | 'startDate' | 'days'>

const PLANS_KEY = 'plans'

export function loadPlans(): TrainingPlan[] {
  return readValidatedList(PLANS_KEY, isTrainingPlan)
}

export function savePlans(plans: TrainingPlan[]): void {
  writeJson(PLANS_KEY, plans)
}

export function clearPlans(): void {
  removeStored(PLANS_KEY)
}
