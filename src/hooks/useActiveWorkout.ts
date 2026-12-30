import { useSyncExternalStore } from 'react'
import { getActiveWorkout, subscribeActiveWorkout } from '@/lib/activeWorkout'
import type { Run } from '@/lib/runState'

/** The workout in progress, or null; every screen sees the same one. */
export function useActiveWorkout(): Run | null {
  return useSyncExternalStore(subscribeActiveWorkout, getActiveWorkout, getActiveWorkout)
}
