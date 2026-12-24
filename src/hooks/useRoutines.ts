import { createContext, useContext } from 'react'
import type { Routine, RoutineInput } from '@/lib/routines'

export type RoutinesStore = {
  /** The user's routines, without those kept only for a plan (`planOnly`). */
  routines: Routine[]
  /** The last write to storage failed, so the changes exist only in memory. */
  saveFailed: boolean
  createRoutine: (input: RoutineInput) => Routine
  updateRoutine: (id: string, input: RoutineInput) => void
  /** Removes the routine for good, or only from the user's list when a plan still uses it. */
  deleteRoutine: (id: string, options: { keepForPlans: boolean }) => void
  /** Puts a routine kept only for a plan back in the user's list. */
  restoreRoutine: (id: string) => void
  /** Removes for good those of these routines that were kept only for a plan. */
  purgePlanOnlyRoutines: (ids: string[]) => void
  /** Finds any routine, also one kept only for a plan. */
  getRoutine: (id: string) => Routine | undefined
  /** Re-reads storage after something replaced it, such as a restored backup. */
  reloadRoutines: () => void
}

export const RoutinesContext = createContext<RoutinesStore | null>(null)

/** Shared routines state for the whole app; requires `RoutinesProvider` above. */
export function useRoutines(): RoutinesStore {
  const store = useContext(RoutinesContext)

  if (!store) {
    throw new Error('useRoutines must be used inside RoutinesProvider')
  }

  return store
}
