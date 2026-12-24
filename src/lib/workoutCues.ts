import { blockRoundPhases, phaseAt } from './roundPhases'
import type { ActiveWorkout } from './routines'
import { playCountdownTick, playCue, type Cue } from './sounds'
import { activityRemaining, activitySeconds, type ClockEvent } from './workoutClock'

/** An event older than this happened while nobody was looking: it is not worth a beep. */
export const FRESH_EVENT_MS = 2000

function cueFor(workout: ActiveWorkout, event: ClockEvent): Cue | null {
  switch (event.type) {
    case 'phase':
      return event.cue
    case 'hold-over':
    case 'round-over':
    case 'cap':
      return 'done'
    case 'block-over':
      // An EMOM's last round has its own countdown; the others end with a cue.
      return workout.routine.blocks.find((block) => block.id === event.blockId)?.kind === 'emom'
        ? null
        : 'done'
    // Work begins after a rest or a countdown; a countdown that ends in a wait is only a nudge.
    case 'rest-over':
      return 'start'
    case 'ready-over':
      return event.started ? 'start' : 'done'
    default:
      return null
  }
}

/** Plays what just happened. Events from catching up are silent. */
export function playClockEvents(workout: ActiveWorkout, events: ClockEvent[], now: number): void {
  for (const event of events) {
    if (now - event.at <= FRESH_EVENT_MS) {
      const cue = cueFor(workout, event)
      if (cue) {
        playCue(cue)
      }
    }
  }
}

/** Seconds until the running activity changes into something the user will notice. */
export function secondsToChange(workout: ActiveWorkout, now: number): number | null {
  const activity = workout.activity
  if (!activity || workout.pausedAt !== null) {
    return null
  }

  const remaining = activityRemaining(workout, now)
  const elapsed = activitySeconds(workout, now)

  if (activity.kind === 'round') {
    const block = workout.routine.blocks.find((item) => item.id === activity.blockId)
    const phases = block && blockRoundPhases(block)
    const position = phases && phaseAt(phases, elapsed)
    const timedWork =
      position?.working === true && phases?.[position.index]?.exercise.target.metric === 'time'
    // Count down to the next change, except to the estimated end of a set of reps.
    const untilChange =
      position && (!position.working || timedWork) && position.changesAt !== null
        ? Math.ceil(position.changesAt - elapsed)
        : null
    return untilChange ?? (position?.working ? null : Math.ceil(remaining ?? 0))
  }

  if (activity.kind === 'block') {
    const block = workout.routine.blocks.find((item) => item.id === activity.blockId)
    if (block?.kind !== 'emom' || remaining === null || remaining <= 0) {
      return null
    }

    return Math.ceil(block.everySeconds - (elapsed % block.everySeconds))
  }

  return remaining === null ? null : Math.ceil(remaining)
}

let lastTick = ''

/** The last seconds before a change tick out loud, once each. Call it on every clock tick. */
export function playCountdown(workout: ActiveWorkout | null, now: number): void {
  const left = workout ? secondsToChange(workout, now) : null
  const activity = workout?.activity
  if (left === null || !activity) {
    lastTick = ''
    return
  }

  const key = `${activity.startedAt}:${left}`
  if (key !== lastTick) {
    lastTick = key
    playCountdownTick(left)
  }
}
