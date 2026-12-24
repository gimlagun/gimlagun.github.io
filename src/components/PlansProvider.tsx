import { useEffect, useRef, useState, type ReactNode } from 'react'
import { subscribeDataReplaced } from '@/lib/dataEvents'
import { PlansContext } from '@/hooks/usePlans'
import {
  dayHistoryAfterEdit,
  dayHistoryAfterRestore,
  localDateKey,
  stampSessionDates,
} from '@/lib/planProgress'
import { loadPlans, savePlans, type TrainingPlan, type TrainingPlanInput } from '@/lib/plans'
import { createId, loadSessions, saveSessions } from '@/lib/routines'

/**
 * Owns the plan list for the app tree, mirroring RoutinesProvider. Plan
 * status only changes through explicit archive/restore actions.
 */
export function PlansProvider({ children }: { children: ReactNode }) {
  const [plans, setPlans] = useState<TrainingPlan[]>(loadPlans)
  // Same contract as RoutinesProvider: loading the app never rewrites storage.
  const saved = useRef(plans)
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    if (saved.current === plans) {
      return
    }

    saved.current = plans
    setSaveFailed(!savePlans(plans))
  }, [plans])

  useEffect(() => subscribeDataReplaced(reloadPlans))

  function reloadPlans(): void {
    const stored = loadPlans()
    // Already in storage: mark it as saved so the effect does not write it back.
    saved.current = stored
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
