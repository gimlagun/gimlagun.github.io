import { useEffect, useState } from 'react'
import { subscribeDataReplaced } from '@/lib/dataEvents'
import {
  appendLoggedResult,
  createLoggedResult,
  loadLoggedResults,
  type LoggedResult,
} from '@/lib/loggedResults'
import { checkState, toLoggedMeters, type CheckState, type CheckTestId } from '@/lib/planCheck'
import type { TrainingPlan } from '@/lib/plans'
import { usePlans } from './usePlans'
import { useProfile } from './useProfile'
import { useSessions } from './useSessions'
import { useToday } from './useToday'

/** The check of a plan and what the user can do with it. */
export function usePlanCheck(plan: TrainingPlan): {
  state: CheckState | null
  choose: (test: CheckTestId | undefined) => void
  /** Ends it for this plan. */
  decline: () => void
  /** Logs a result as typed. False when it could not be stored. */
  log: (test: CheckTestId, typed: number, exerciseName: string) => boolean
} {
  const { updatePlan } = usePlans()
  const { profile } = useProfile()
  const sessions = useSessions()
  const today = useToday()
  const [results, setResults] = useState<LoggedResult[]>(loadLoggedResults)

  useEffect(() => subscribeDataReplaced(() => setResults(loadLoggedResults())), [])

  function log(test: CheckTestId, typed: number, exerciseName: string): boolean {
    const result = createLoggedResult({
      exerciseName,
      // Not the catalog's exercise: its history is in repetitions, or in other distances.
      catalogId: null,
      metric: 'distance',
      sets: [{ value: toLoggedMeters(test, typed), weightKg: null }],
      performedAt: new Date().toISOString(),
    })
    if (!appendLoggedResult(result)) {
      return false
    }

    setResults(loadLoggedResults())
    updatePlan(plan.id, {
      check: { test, resultIds: [...(plan.check?.resultIds ?? []), result.id] },
    })
    return true
  }

  return {
    state: checkState(plan, sessions, results, profile, today),
    choose: (test) => updatePlan(plan.id, { check: test && { test, resultIds: [] } }),
    decline: () => updatePlan(plan.id, { check: null }),
    log,
  }
}
