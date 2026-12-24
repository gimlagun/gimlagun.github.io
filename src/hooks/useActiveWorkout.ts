import { useSyncExternalStore } from 'react'
import { getActiveWorkout, subscribeActiveWorkout } from '@/lib/activeWorkout'
import type { ActiveWorkout } from '@/lib/routines'

/** The workout in progress, or null; every screen sees the same one. */
export function useActiveWorkout(): ActiveWorkout | null {
  return useSyncExternalStore(subscribeActiveWorkout, getActiveWorkout)
}
