import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PlansContext } from '@/hooks/usePlans'
import { loadPlans, savePlans, type TrainingPlan, type TrainingPlanInput } from '@/lib/plans'
import { createId } from '@/lib/routines'

/**
 * Owns the plan list for the app tree, mirroring RoutinesProvider. Plan
 * status only changes through explicit archive/restore actions.
 */
export function PlansProvider({ children }: { children: ReactNode }) {
  const [plans, setPlans] = useState<TrainingPlan[]>(loadPlans)
  // Same contract as RoutinesProvider: loading the app never rewrites storage.
  const saved = useRef(plans)

  useEffect(() => {
    if (saved.current === plans) {
      return
    }

    saved.current = plans
    savePlans(plans)
  }, [plans])

  function reloadPlans(): void {
    const stored = loadPlans()
    // Already in storage: mark it as saved so the effect does not write it back.
    saved.current = stored
    setPlans(stored)
  }

  function createPlan(input: TrainingPlanInput): TrainingPlan {
    const timestamp = new Date().toISOString()
    const plan: TrainingPlan = {
      id: createId(),
      ...input,
      generator: input.generator ?? null,
      status: 'active',
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    setPlans((previous) => [...previous, plan])
    return plan
  }

  function updatePlan(id: string, input: TrainingPlanInput): void {
    setPlans((previous) =>
      previous.map((plan) =>
        plan.id === id ? { ...plan, ...input, updatedAt: new Date().toISOString() } : plan,
      ),
    )
  }

  function updateStatus(id: string, status: TrainingPlan['status']): void {
    setPlans((previous) =>
      previous.map((plan) =>
        plan.id === id ? { ...plan, status, updatedAt: new Date().toISOString() } : plan,
      ),
    )
  }

  function deletePlan(id: string): void {
    setPlans((previous) => previous.filter((plan) => plan.id !== id))
  }

  function getPlan(id: string): TrainingPlan | undefined {
    return plans.find((plan) => plan.id === id)
  }

  return (
    <PlansContext.Provider
      value={{
        plans,
        activePlans: plans.filter((plan) => plan.status === 'active'),
        createPlan,
        updatePlan,
        deletePlan,
        getPlan,
        reloadPlans,
        archivePlan: (id) => updateStatus(id, 'archived'),
        restorePlan: (id) => updateStatus(id, 'active'),
      }}
    >
      {children}
    </PlansContext.Provider>
  )
}
