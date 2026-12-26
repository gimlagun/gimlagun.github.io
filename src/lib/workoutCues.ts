import i18n from '@/i18n'
import { blockRoundPhases, phaseAt } from './roundPhases'
import type { ActiveWorkout, RoutineBlock } from './routines'
import { currentLanguage } from './locale'
import { speechForChange, speechForSecond } from './spokenCues'
import { cueMs, playCue, readSoundEnabled, type Cue } from './sounds'
import { stepNeedsStart, trainingSteps } from './trainingStatus'
import { countDoneSets, isStepDone, type WorkoutStep } from './workout'
import { readVoiceEnabled, speak } from './voice'
import {
  activityRemaining,
  activitySeconds,
  blockSeconds,
  currentBlock,
  hasWorkLeft,
  type ClockEvent,
} from './workoutClock'

/** An event older than this happened while nobody was looking: it is not worth a beep. */
export const FRESH_EVENT_MS = 2000

/** One change of the workout, made by the clock or by the user. */
export type WorkoutChange = {
  before: ActiveWorkout
  after: ActiveWorkout
  events: ClockEvent[]
  now: number
  /** An action of the user, which counts even when the clock had nothing due. */
  byUser: boolean
}

function firstOpenStep(workout: ActiveWorkout, now: number): WorkoutStep | undefined {
  const { steps } = trainingSteps(workout, (key) => key, 'en')
  return steps.find(
    (step) => !isStepDone(step, workout.entries, (id) => blockSeconds(workout, id, now)),
  )
}

/** Work with no clock running: go at once, or tell the user that Start is theirs to press. */
function idleCue(workout: ActiveWorkout, now: number): Cue {
  const step = firstOpenStep(workout, now)
  return step && stepNeedsStart(currentBlock(workout, now), step) ? 'turn' : 'start'
}

/** What the state after `event` asks of the user. */
function stateCue(workout: ActiveWorkout, event: ClockEvent, now: number): Cue {
  const kind = workout.activity?.kind
  if (kind !== undefined) {
    return kind === 'rest' || kind === 'ready' ? 'done' : 'start'
  }

  // Work whose time ran out is over: without a Start to press, the news is to stop.
  const cue = idleCue(workout, now)
  return cue === 'start' && event.type !== 'rest-over' ? 'done' : cue
}

/**
 * The one cue of a change, or null. It says what to do from now on, so it is read from the
 * state the change led to: several things ending at once still make one sound.
 */
export function cueForChange({ before, after, events, now, byUser }: WorkoutChange): Cue | null {
  // What the clock did while nobody looked is not worth a beep.
  const event = events.filter((item) => now - item.at <= FRESH_EVENT_MS).at(-1)
  if (!event && !byUser) {
    return null
  }

  // Just before the event: a block clock that ran out counts as done from that moment on.
  const hadWorkLeft = hasWorkLeft(before, event ? event.at - 1 : now)
  if (hadWorkLeft && !hasWorkLeft(after, now)) {
    return 'finish'
  }

  if (event) {
    switch (event.type) {
      case 'phase':
        return event.cue === 'change' ? null : event.cue
      case 'cap':
        return 'done'
      default:
        return hasWorkLeft(after, now) ? stateCue(after, event, now) : 'done'
    }
  }

  // A set ticked by hand: the next one begins, unless a rest or a running clock says otherwise.
  const ticked =
    countDoneSets(after.routine, after.entries) > countDoneSets(before.routine, before.entries)
  if (!ticked || after.activity !== null || after.pausedAt !== null) {
    return null
  }

  const from = firstOpenStep(before, now)
  const to = firstOpenStep(after, now)
  return from?.key === to?.key && from?.index === to?.index ? null : idleCue(after, now)
}

const voiceOn = () => readSoundEnabled() && readVoiceEnabled()

/** The beep marks the exact moment and the voice follows it, never over it. */
function speakAfter(cue: Cue | null, text: string | null): void {
  if (text) {
    speak(text, currentLanguage(), cue ? cueMs(cue) : 0)
  }
}

/** Plays the cue of a change, if it has one, and says what the beep cannot. */
export function playChange(change: WorkoutChange): void {
  const cue = cueForChange(change)
  if (cue) {
    playCue(cue)
  }

  if (voiceOn()) {
    const fresh = {
      ...change,
      events: change.events.filter((event) => change.now - event.at <= FRESH_EVENT_MS),
    }
    speakAfter(cue, speechForChange(fresh, cue, i18n.t, currentLanguage()))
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
    if (block?.kind === 'forTime' && block.timeCapSeconds) {
      return elapsed < block.timeCapSeconds ? Math.ceil(block.timeCapSeconds - elapsed) : null
    }
    if (remaining === null || remaining <= 0) {
      return null
    }

    return block?.kind === 'emom'
      ? Math.ceil(block.everySeconds - (elapsed % block.everySeconds))
      : Math.ceil(remaining)
  }

  return remaining === null ? null : Math.ceil(remaining)
}

/** The warning to be back in place comes this long before work begins. */
export const SOON_SECONDS = 10
/** A shorter break needs no warning: it has only just begun. */
const MIN_WARNED_SECONDS = 20

/** Whether the next round begins right after this one: not after the last, nor before a rest. */
function leadsIntoRound(block: RoutineBlock, roundIndex: number): boolean {
  switch (block.kind) {
    case 'sets':
      return block.restSeconds === 0 && roundIndex + 1 < block.sets
    case 'circuit':
      return block.restBetweenRoundsSeconds === 0 && roundIndex + 1 < block.rounds
    case 'emom':
      return roundIndex + 1 < block.rounds
    default:
      return false
  }
}

/**
 * Length of the break under way, or of the window that has one at its end, when work follows
 * on its own; null while the clock times the work itself.
 */
function breakSeconds(workout: ActiveWorkout, now: number): number | null {
  const activity = workout.activity
  if (activity?.kind === 'rest' || activity?.kind === 'ready') {
    return activity.seconds
  }
  if (activity?.kind !== 'round' && activity?.kind !== 'block') {
    return null
  }

  const block = workout.routine.blocks.find((item) => item.id === activity.blockId)
  const elapsed = activitySeconds(workout, now)
  if (activity.kind === 'block') {
    return block?.kind === 'emom' && leadsIntoRound(block, Math.floor(elapsed / block.everySeconds))
      ? block.everySeconds
      : null
  }

  if (!block || block.kind === 'interval') {
    return null
  }

  const phases = blockRoundPhases(block)
  if (!phases) {
    // Reps and the rest after them share the window; a hold fills it with work.
    const held = block.kind === 'sets' && block.exercise.target.metric === 'time'
    return held || !leadsIntoRound(block, activity.roundIndex) ? null : activity.seconds
  }

  const { index, working, changesAt } = phaseAt(phases, elapsed)
  if (working || (changesAt === null && !leadsIntoRound(block, activity.roundIndex))) {
    return null
  }
  return (changesAt ?? activity.seconds) - (phases[index]?.endsAt ?? 0)
}

/** The cue of a second of a countdown: the warning before work, then 3, 2, 1. */
function countdownCue(workout: ActiveWorkout, left: number, now: number): Cue | null {
  if (left >= 1 && left <= 3) {
    return 'tick'
  }

  return left === SOON_SECONDS && (breakSeconds(workout, now) ?? 0) >= MIN_WARNED_SECONDS
    ? 'soon'
    : null
}

let lastTick = ''

/** Counts down to a change out loud, once a second. Call it on every clock tick. */
export function playCountdown(workout: ActiveWorkout | null, now: number): void {
  const left = workout ? secondsToChange(workout, now) : null
  const activity = workout?.activity
  if (!workout || left === null || !activity) {
    lastTick = ''
    return
  }

  const key = `${activity.startedAt}:${left}`
  if (key !== lastTick) {
    lastTick = key
    const cue = countdownCue(workout, left, now)
    if (cue) {
      playCue(cue)
    }
    if (voiceOn()) {
      speakAfter(cue, speechForSecond(workout, cue, now, i18n.t))
    }
  }
}
