import { useEffect, useRef, useState, type ReactNode } from 'react'
import { subscribeDataReplaced } from '@/lib/dataEvents'
import { PlansContext } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import {
  dayHistoryAfterEdit,
  dayHistoryAfterRestore,
  localDateKey,
  stampSessionDates,
} from '@/lib/planProgress'
import {
  loadPlans,
  plansUsingRoutine,
  savePlans,
  type TrainingPlan,
  type TrainingPlanInput,
} from '@/lib/plans'
import { createId, loadSessions, saveSessions } from '@/lib/routines'

/**
 * Owns the plan list for the app tree, mirroring RoutinesProvider. Plan
 * status only changes through explicit archive/restore actions. Requires
 * `RoutinesProvider` above.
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
      status: 'active',
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    setPlans((previous) => [...previous, plan])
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
    const unused = before.days.flatMap(({ routineId }) =>
      routineId !== null && plansUsingRoutine(remaining, routineId).length === 0 ? [routineId] : [],
    )
    if (unused.length > 0) {
      purgePlanOnlyRoutines(unused)
    }
  }

  function updatePlan(id: string, input: TrainingPlanInput): void {
    const current = plans.find((plan) => plan.id === id)
    // Sessions without a slot date would move with the start date, so date them first.
    if (current && current.startDate !== input.startDate) {
      const stamped = stampSessionDates(loadSessions(), current)
      if (stamped) {
        saveSessions(stamped)
      }
    }

    const today = localDateKey(new Date())
    change(id, (plan) => ({
      ...input,
      dayHistory: dayHistoryAfterEdit(plan, input.days, today),
    }))

    if (current) {
      purgeRoutines(
        current,
        plans.map((plan) => (plan.id === id ? { ...plan, days: input.days } : plan)),
      )
    }
  }

  function archivePlan(id: string): void {
    change(id, () => ({ status: 'archived', archivedAt: localDateKey(new Date()) }))
  }

  function restorePlan(id: string): void {
    const today = localDateKey(new Date())
    change(id, (plan) => ({
      status: 'active',
      archivedAt: null,
      dayHistory: dayHistoryAfterRestore(plan, today),
    }))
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
        activePlans: plans.filter((plan) => plan.status === 'active'),
        createPlan,
        updatePlan,
        deletePlan,
        getPlan,
        reloadPlans,
        archivePlan,
        restorePlan,
      }}
    >
      {children}
    </PlansContext.Provider>
  )
}
