import type { Run, RunEvent } from './runState'
import {
  compiledRun,
  currentSegment,
  elapsedSeconds,
  leadRemaining,
  remainingSeconds,
  runPhase,
  segmentDone,
} from './runTimeline'
import type { Segment } from './segment'
import type { Cue } from './sounds'

/**
 * The sounds of a workout over the timeline, read only from its segments and `runPhase`
 * (`docs/workout-model-v2.md`, "Cues"). Pure: playing them is up to the caller.
 */

/** An event older than this happened while nobody was looking: it is not worth a beep. */
export const FRESH_EVENT_MS = 2000

/** The warning to be back in place comes this long before work begins. */
export const SOON_SECONDS = 10

/** A shorter break needs no warning: it has only just begun. */
const MIN_WARNED_SECONDS = 20

/** One change of the workout, made by the clock or by the user. */
export type RunChange = {
  before: Run
  after: Run
  events: RunEvent[]
  now: number
  /** An action of the user, which counts even when the clock had nothing due. */
  byUser: boolean
}

function indexOf(run: Run, segment: Segment | null): number {
  return segment ? (compiledRun(run).indexOf.get(segment.id) ?? -1) : -1
}

/** What the segment the workout arrived at asks of the user. */
function arrivalCue(after: Run, arrived: Segment, ended: Segment | null, now: number): Cue {
  switch (arrived.role) {
    case 'setup':
      return 'turn'
    case 'ready':
      return arrived.side === 'right' ? 'switch' : 'done'
    case 'rest':
      return 'done'
    case 'work':
      if (runPhase(after, now) === 'waiting') {
        return 'turn'
      }

      // Work with nothing to time after work that ran out: the news is to stop.
      return ended?.role === 'work' && arrived.ends.by === 'user' && !arrived.stopwatch
        ? 'done'
        : 'start'
  }
}

/**
 * The one cue of a change, or null. It says what to do from now on, so it is read from the state
 * the change led to: several things ending at once still make one sound. `finish` wins over
 * `turn`, `switch`, `done` and `start`.
 */
export function cueForRunChange({ before, after, events, now, byUser }: RunChange): Cue | null {
  // What the clock did while nobody looked is not worth a beep.
  const event = events.filter((item) => now - item.at <= FRESH_EVENT_MS).at(-1)
  if (!event && !byUser) {
    return null
  }

  if (before.position && !after.position) {
    return 'finish'
  }

  const arrived = currentSegment(after)
  if (!arrived) {
    return null
  }

  if (event) {
    if (event.type === 'cap') {
      return 'done'
    }

    const ended =
      event.type === 'segment-over'
        ? (compiledRun(before).timeline.find((segment) => segment.id === event.segmentId) ?? null)
        : null
    return arrivalCue(after, arrived, ended, now)
  }

  // An action of the user: only a step forward to work or a setup is news to them.
  const was = currentSegment(before)
  if (indexOf(after, arrived) <= indexOf(before, was)) {
    return null
  }

  const cue = arrivalCue(after, arrived, null, now)
  return cue === 'turn' || (cue === 'start' && runPhase(after, now) === 'work') ? cue : null
}

/** Whole seconds until the running segment changes into something the user will notice. */
export function secondsToChange(run: Run, now: number): number | null {
  const position = run.position
  const segment = currentSegment(run)
  if (!position || !segment || run.pausedAt !== null || run.startedAt === null) {
    return null
  }

  if (position.lead) {
    return Math.ceil(leadRemaining(run, now) ?? 0)
  }

  if (position.startedAt === null) {
    return null
  }

  if (segment.ends.by === 'user') {
    const cap = segment.ends.capSeconds
    const elapsed = elapsedSeconds(run, now)
    return cap !== null && elapsed < cap ? Math.ceil(cap - elapsed) : null
  }

  const remaining = remainingSeconds(run, now)
  return remaining === null || remaining <= 0 ? null : Math.ceil(remaining)
}

/** Whether work follows a break, or an `every` window, long enough to be warned of it. */
function warnsBeforeWork(run: Run): boolean {
  const position = run.position
  const segment = currentSegment(run)
  if (!position || !segment || position.lead || position.seconds === null) {
    return false
  }

  const isBreak = segment.role === 'rest' || segment.role === 'ready' || segment.restInside
  const { timeline } = compiledRun(run)
  const next = timeline[(compiledRun(run).indexOf.get(segment.id) ?? -1) + 1]
  return (
    isBreak &&
    position.seconds >= MIN_WARNED_SECONDS &&
    next?.role === 'work' &&
    !segmentDone(run, next)
  )
}

/**
 * The cue of a second of a countdown: the warning before work, then 3, 2, 1. `seconds` is what is
 * left, for the voice. Null when this second has no sound.
 */
export function countdownCue(run: Run, now: number): { cue: Cue; seconds: number } | null {
  const seconds = secondsToChange(run, now)
  if (seconds === null) {
    return null
  }

  if (seconds >= 1 && seconds <= 3) {
    return { cue: 'tick', seconds }
  }

  return seconds === SOON_SECONDS && warnsBeforeWork(run) ? { cue: 'soon', seconds } : null
}
