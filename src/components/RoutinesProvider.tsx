import { useEffect, useRef, useState, type ReactNode } from 'react'
import { subscribeDataReplaced } from '@/lib/dataEvents'
import { RoutinesContext } from '@/hooks/useRoutines'
import {
  createId,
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
  const [routines, setRoutines] = useState<Routine[]>(loadRoutines)
  // Reads never write: unreadable entries stay in storage (and quarantine)
  // until the user actually changes something.
  const saved = useRef(routines)
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    if (saved.current === routines) {
      return
    }

    saved.current = routines
    setSaveFailed(!saveRoutines(routines))
  }, [routines])

  useEffect(() => subscribeDataReplaced(reloadRoutines))

  function reloadRoutines(): void {
    const stored = loadRoutines()
    // Already in storage: mark it as saved so the effect does not write it back.
    saved.current = stored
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

  function updateRoutine(id: string, input: RoutineInput): void {
    setRoutines((previous) =>
      previous.map((routine) =>
        routine.id === id ? { ...routine, ...input, updatedAt: new Date().toISOString() } : routine,
      ),
    )
  }

  function deleteRoutine(id: string): void {
    setRoutines((previous) => previous.filter((routine) => routine.id !== id))
  }

  function getRoutine(id: string): Routine | undefined {
    return routines.find((routine) => routine.id === id)
  }

  return (
    <RoutinesContext.Provider
      value={{
        routines,
        saveFailed,
        createRoutine,
        updateRoutine,
        deleteRoutine,
        getRoutine,
        reloadRoutines,
      }}
    >
      {children}
    </RoutinesContext.Provider>
  )
}
