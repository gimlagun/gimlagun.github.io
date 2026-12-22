import { useState } from 'react'
import {
  createId,
  loadRoutines,
  saveRoutines,
  type Routine,
  type RoutineInput,
} from '../lib/routines'

export function useRoutines() {
  const [routines, setRoutines] = useState<Routine[]>(loadRoutines)

  function persist(next: Routine[]) {
    setRoutines(next)
    saveRoutines(next)
  }

  function createRoutine(input: RoutineInput): Routine {
    const timestamp = new Date().toISOString()
    const routine: Routine = {
      id: createId(),
      ...input,
      createdAt: timestamp,
      updatedAt: timestamp,
    }

    persist([...routines, routine])
    return routine
  }

  function updateRoutine(id: string, input: RoutineInput): void {
    persist(
      routines.map((routine) =>
        routine.id === id ? { ...routine, ...input, updatedAt: new Date().toISOString() } : routine,
      ),
    )
  }

  function deleteRoutine(id: string): void {
    persist(routines.filter((routine) => routine.id !== id))
  }

  function getRoutine(id: string): Routine | undefined {
    return routines.find((routine) => routine.id === id)
  }

  return { routines, createRoutine, updateRoutine, deleteRoutine, getRoutine }
}
