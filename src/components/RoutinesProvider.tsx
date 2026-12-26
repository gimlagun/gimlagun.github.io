import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { subscribeDataReplaced } from '@/lib/dataEvents'
import { RoutinesContext } from '@/hooks/useRoutines'
import {
  createId,
  listedRoutines,
  loadRoutines,
  saveRoutines,
  type Routine,
  type RoutineInput,
} from '@/lib/routines'

/**
 * Owns the routine list for the app tree. Every consumer shares one state
 * instead of keeping its own snapshot, so changes are visible everywhere.
 */
export function RoutinesProvider({ children }: { children: ReactNode }) {
  /** Every stored routine, also those kept only for a plan. */
  const [routines, setRoutines] = useState<Routine[]>(loadRoutines)
  const listed = useMemo(() => listedRoutines(routines), [routines])
  // Reads never write: unreadable entries stay in storage (and quarantine)
  // until the user actually changes something.
  const inStorage = useRef(new WeakSet([routines]))
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    if (inStorage.current.has(routines)) {
      return
    }

    inStorage.current.add(routines)
    setSaveFailed(!saveRoutines(routines))
  }, [routines])

  useEffect(() => subscribeDataReplaced(reloadRoutines))

  function reloadRoutines(): void {
    const stored = loadRoutines()
    // Mark it, so the effect does not write it back: not even when another reload (a delete in
    // another tab sends several) comes before the effect of this one.
    inStorage.current.add(stored)
    setRoutines(stored)
    setSaveFailed(false)
  }

  function createRoutine(input: RoutineInput): Routine {
    const timestamp = new Date().toISOString()
    const routine: Routine = {
      id: createId(),
      ...input,
      libraryId: input.libraryId ?? null,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    setRoutines((previous) => [...previous, routine])
    return routine
  }

  function change(id: string, patch: Partial<Routine>): void {
    setRoutines((previous) =>
      previous.map((routine) =>
        routine.id === id ? { ...routine, ...patch, updatedAt: new Date().toISOString() } : routine,
      ),
    )
  }

  function updateRoutine(id: string, input: RoutineInput): void {
    change(id, input)
  }

  function deleteRoutine(id: string, { keepForPlans }: { keepForPlans: boolean }): void {
    if (keepForPlans) {
      change(id, { planOnly: true })
    } else {
      setRoutines((previous) => previous.filter((routine) => routine.id !== id))
    }
  }

  function restoreRoutine(id: string): void {
    change(id, { planOnly: undefined })
  }

  function purgePlanOnlyRoutines(ids: string[]): void {
    const purged = (routine: Routine) => routine.planOnly === true && ids.includes(routine.id)
    // The same list when nothing goes, so nothing is written.
    setRoutines((previous) =>
      previous.some(purged) ? previous.filter((routine) => !purged(routine)) : previous,
    )
  }

  function getRoutine(id: string): Routine | undefined {
    return routines.find((routine) => routine.id === id)
  }

  return (
    <RoutinesContext.Provider
      value={{
        routines: listed,
        saveFailed,
        createRoutine,
        updateRoutine,
        deleteRoutine,
        restoreRoutine,
        purgePlanOnlyRoutines,
        getRoutine,
        reloadRoutines,
      }}
    >
      {children}
    </RoutinesContext.Provider>
  )
}
