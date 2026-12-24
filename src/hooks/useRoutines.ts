import { createContext, useContext } from 'react'
import type { Routine, RoutineInput } from '@/lib/routines'

export type RoutinesStore = {
  routines: Routine[]
  /** The last write to storage failed, so the changes exist only in memory. */
  saveFailed: boolean
  createRoutine: (input: RoutineInput) => Routine
  updateRoutine: (id: string, input: RoutineInput) => void
  deleteRoutine: (id: string) => void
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
