import { createContext, useContext } from 'react'
import type { TrainingPlan, TrainingPlanInput } from '@/lib/plans'

export type PlansStore = {
  plans: TrainingPlan[]
  /** The last write to storage failed, so the changes exist only in memory. */
  saveFailed: boolean
  activePlans: TrainingPlan[]
  createPlan: (input: TrainingPlanInput) => TrainingPlan
  updatePlan: (id: string, input: TrainingPlanInput) => void
  deletePlan: (id: string) => void
  getPlan: (id: string) => TrainingPlan | undefined
  archivePlan: (id: string) => void
  restorePlan: (id: string) => void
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
