import { useEffect, useRef, useState, type ReactNode } from 'react'
import { subscribeDataReplaced } from '@/lib/dataEvents'
import { PlansContext } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import {
  currentPlan,
  loadPlans,
  plansUsingRoutine,
  savePlans,
  withRoutineReplaced,
  type TrainingPlan,
  type TrainingPlanInput,
} from '@/lib/plans'
import { createId } from '@/lib/routines'

/** The plans with none in use. Those that already wait are not touched, so sync has less to send. */
function waiting(plans: TrainingPlan[], timestamp: string): TrainingPlan[] {
  return plans.map((plan) =>
    plan.currentSince === null ? plan : { ...plan, currentSince: null, updatedAt: timestamp },
  )
}

/**
 * Owns the plan list for the app tree, mirroring RoutinesProvider. At most
 * one plan is the current one: making or choosing another leaves it waiting.
 * Requires `RoutinesProvider` above.
 */
export function PlansProvider({ children }: { children: ReactNode }) {
  const { purgePlanOnlyRoutines } = useRoutines()
  const [plans, setPlans] = useState<TrainingPlan[]>(loadPlans)
  // Same contract as RoutinesProvider: loading the app never rewrites storage.
  const inStorage = useRef(new WeakSet([plans]))
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    if (inStorage.current.has(plans)) {
      return
    }

    inStorage.current.add(plans)
    setSaveFailed(!savePlans(plans))
  }, [plans])

  useEffect(() => subscribeDataReplaced(reloadPlans))

  function reloadPlans(): void {
    const stored = loadPlans()
    // Mark it, so the effect does not write it back: not even when another reload (a delete in
    // another tab sends several) comes before the effect of this one.
    inStorage.current.add(stored)
    setPlans(stored)
    setSaveFailed(false)
  }

  function createPlan(input: TrainingPlanInput): TrainingPlan {
    const timestamp = new Date().toISOString()
    const plan: TrainingPlan = {
      id: createId(),
      ...input,
      generator: input.generator ?? null,
      currentSince: timestamp,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    setPlans((previous) => [...waiting(previous, timestamp), plan])
    return plan
  }

  function change(id: string, patch: (plan: TrainingPlan) => Partial<TrainingPlan>): void {
    setPlans((previous) =>
      previous.map((plan) =>
        plan.id === id ? { ...plan, ...patch(plan), updatedAt: new Date().toISOString() } : plan,
      ),
    )
  }

  /**
   * Removes the deleted routines that `before` was the last plan to use. Only for the user's own
   * plan changes: plans missing after a load or a sync say nothing about the routines.
   */
  function purgeRoutines(before: TrainingPlan, remaining: TrainingPlan[]): void {
    const unused = before.routineIds.filter(
      (routineId) => plansUsingRoutine(remaining, routineId).length === 0,
    )
    if (unused.length > 0) {
      purgePlanOnlyRoutines(unused)
    }
  }

  function updatePlan(id: string, input: Partial<TrainingPlanInput>): void {
    change(id, () => input)

    const current = plans.find((plan) => plan.id === id)
    if (current) {
      purgeRoutines(
        current,
        plans.map((plan) => (plan.id === id ? { ...plan, ...input } : plan)),
      )
    }
  }

  function replaceRoutine(id: string, from: string, to: string): void {
    const plan = getPlan(id)
    if (plan) {
      updatePlan(id, withRoutineReplaced(plan, from, to))
    }
  }

  function choosePlan(id: string | null): void {
    const timestamp = new Date().toISOString()
    setPlans((previous) =>
      waiting(previous, timestamp).map((plan) =>
        plan.id === id ? { ...plan, currentSince: timestamp, updatedAt: timestamp } : plan,
      ),
    )
  }

  function deletePlan(id: string): void {
    setPlans((previous) => previous.filter((plan) => plan.id !== id))

    const current = plans.find((plan) => plan.id === id)
    if (current) {
      purgeRoutines(
        current,
        plans.filter((plan) => plan.id !== id),
      )
    }
  }

  function getPlan(id: string): TrainingPlan | undefined {
    return plans.find((plan) => plan.id === id)
  }

  return (
    <PlansContext.Provider
      value={{
        plans,
        saveFailed,
        currentPlan: currentPlan(plans),
        createPlan,
        updatePlan,
        deletePlan,
        getPlan,
        reloadPlans,
        choosePlan,
        replaceRoutine,
      }}
    >
      {children}
    </PlansContext.Provider>
  )
}
