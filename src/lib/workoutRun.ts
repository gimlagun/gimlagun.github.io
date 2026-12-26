import { getActiveWorkout, setActiveWorkout } from './activeWorkout'
import { restartNow } from './nowClock'
import type { ActiveWorkout } from './routines'
import { countEvent } from './usage'
import { advance, type ClockEvent } from './workoutClock'
import { playChange } from './workoutCues'

type ClockListener = (workout: ActiveWorkout, events: ClockEvent[], now: number) => void
const clockListeners = new Set<ClockListener>()

/** Hears what the clock did, whoever made it do it. The announcer uses this away from the page. */
export function subscribeClockEvents(listener: ClockListener): () => void {
  clockListeners.add(listener)
  return () => {
    clockListeners.delete(listener)
  }
}

function report(
  before: ActiveWorkout,
  workout: ActiveWorkout,
  events: ClockEvent[],
  now: number,
  byUser: boolean,
) {
  playChange({ before, after: workout, events, now, byUser })
  if (events.length > 0) {
    for (const listener of clockListeners) {
      listener(workout, events, now)
    }
  }
}

/**
 * A laptop can sleep with its page visible and no event to say so: a gap this long since the
 * last look means nobody was attending what came due in it.
 */
export const MAX_ATTENDED_GAP_MS = 5000

/** When this tab last brought the workout up to date; null before the first time. */
let lastSyncAt: number | null = null

/**
 * Applies everything due up to `now` to the stored workout and plays its cues. `attended`
 * means the workout page is open and visible; what came due long before `now` is applied as
 * unattended first. Returns the workout as it is now.
 */
export function syncWorkout(attended: boolean, now: number = Date.now()): ActiveWorkout | null {
  if (attended && lastSyncAt !== null && now - lastSyncAt > MAX_ATTENDED_GAP_MS) {
    syncWorkout(false, now)
  }

  const workout = getActiveWorkout()
  if (!workout) {
    lastSyncAt = null
    return null
  }

  lastSyncAt = now
  const result = advance(workout, now, attended)
  if (result.workout !== workout) {
    setActiveWorkout(result.workout)
  }
  report(workout, result.workout, result.events, now, false)
  return result.workout
}

/**
 * An action of the user: first everything due up to now, then the change, then whatever the
 * change made due (a skipped rest carries on). Nothing is written when nothing changed.
 * `attended` is false for an action taken away from the workout page.
 */
export function runAction(
  change: (workout: ActiveWorkout, now: number) => ActiveWorkout,
  now: number = Date.now(),
  attended: boolean = true,
): ActiveWorkout | null {
  const synced = syncWorkout(attended, now)
  if (!synced) {
    return null
  }

  const changed = change(synced, now)
  const result = advance(changed, now, attended)
  if (result.workout !== synced) {
    setActiveWorkout(result.workout)
  }
  if (synced.startedAt === null && result.workout.startedAt !== null) {
    countEvent('workout-started')
  }
  report(synced, result.workout, result.events, now, true)
  restartNow()
  return result.workout
}
