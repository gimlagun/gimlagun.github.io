import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { subscribeDataReplaced } from '@/lib/dataEvents'
import { RoutinesContext, type DeletedRoutine } from '@/hooks/useRoutines'
import { followLibrary } from '@/lib/libraryVersion'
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
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  // What storage holds of a library routine is only the user's part: the rest is read live.
  const current = useMemo(
    () => routines.map((routine) => followLibrary(routine, language)),
    [routines, language],
  )
  const listed = useMemo(() => listedRoutines(current), [current])
  // Reads never write: unreadable entries stay in storage (and quarantine)
  // until the user actually changes something.
  const inStorage = useRef(new WeakSet([routines]))
  const [saveFailed, setSaveFailed] = useState(false)
  const [deleted, setDeleted] = useState<DeletedRoutine | null>(null)
  const { pathname } = useLocation()

  // A routine is deleted on the home, or on its own page, which then opens the home.
  useEffect(() => {
    if (pathname !== '/routines') {
      setDeleted(null)
    }
  }, [pathname])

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
      libraryRoutineId: input.libraryRoutineId ?? null,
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
    const index = routines.findIndex((routine) => routine.id === id)
    const routine = routines[index]
    setDeleted(routine ? { routine, index, keptForPlans: keepForPlans } : null)
    if (keepForPlans) {
      change(id, { planOnly: true })
    } else {
      setRoutines((previous) => previous.filter((routine) => routine.id !== id))
    }
  }

  function undoDelete(): void {
    if (!deleted) {
      return
    }

    const { routine, index } = deleted
    setDeleted(null)
    setRoutines((previous) =>
      previous.some(({ id }) => id === routine.id)
        ? // Kept for a plan, and maybe changed since: only its place in the list comes back.
          previous.map((item) =>
            item.id === routine.id
              ? { ...item, planOnly: undefined, updatedAt: new Date().toISOString() }
              : item,
          )
        : [...previous.slice(0, index), routine, ...previous.slice(index)],
    )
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
    return current.find((routine) => routine.id === id)
  }

  return (
    <RoutinesContext.Provider
      value={{
        routines: listed,
        saveFailed,
        createRoutine,
        updateRoutine,
        deleteRoutine,
        deleted,
        undoDelete,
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
