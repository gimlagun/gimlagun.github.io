import { getActiveWorkout, setActiveWorkout } from './activeWorkout'
import { restartNow } from './nowClock'
import type { ActiveWorkout } from './routines'
import { advance } from './workoutClock'
import { playClockEvents } from './workoutCues'

/**
 * Applies everything due up to `now` to the stored workout and plays its cues. `attended`
 * means the workout page is open and visible. Returns the workout as it is now.
 */
export function syncWorkout(attended: boolean, now: number = Date.now()): ActiveWorkout | null {
  const workout = getActiveWorkout()
  if (!workout) {
    return null
  }

  const result = advance(workout, now, attended)
  if (result.workout !== workout) {
    setActiveWorkout(result.workout)
  }
  playClockEvents(result.workout, result.events, now)
  return result.workout
}

/**
 * An action of the user: first everything due up to now, then the change, then whatever the
 * change made due (a skipped rest carries on). Nothing is written when nothing changed.
 */
export function runAction(
  change: (workout: ActiveWorkout, now: number) => ActiveWorkout,
  now: number = Date.now(),
): ActiveWorkout | null {
  const synced = syncWorkout(true, now)
  if (!synced) {
    return null
  }

  const changed = change(synced, now)
  const result = advance(changed, now, true)
  if (result.workout !== synced) {
    setActiveWorkout(result.workout)
  }
  playClockEvents(result.workout, result.events, now)
  restartNow()
  return result.workout
}
