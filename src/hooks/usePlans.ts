import { createContext, useContext } from 'react'
import type { TrainingPlan, TrainingPlanInput } from '@/lib/plans'

export type PlansStore = {
  plans: TrainingPlan[]
  /** The last write to storage failed, so the changes exist only in memory. */
  saveFailed: boolean
  /** The plan in use; the others wait. */
  currentPlan: TrainingPlan | null
  /** The new plan becomes the current one. */
  createPlan: (input: TrainingPlanInput) => TrainingPlan
  updatePlan: (id: string, input: Partial<TrainingPlanInput>) => void
  deletePlan: (id: string) => void
  getPlan: (id: string) => TrainingPlan | undefined
  /** Makes a plan the current one, or none with null. */
  choosePlan: (id: string | null) => void
  /** Puts a routine in the place of another in one plan, with the workouts of both. */
  replaceRoutine: (planId: string, from: string, to: string) => void
  /** Re-reads storage after something replaced it, such as a restored backup. */
  reloadPlans: () => void
}

export const PlansContext = createContext<PlansStore | null>(null)

/** Shared plans state for the whole app; requires `PlansProvider` above. */
export function usePlans(): PlansStore {
  const store = useContext(PlansContext)

  if (!store) {
    throw new Error('usePlans must be used inside PlansProvider')
  }

  return store
}
