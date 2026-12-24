import { exerciseSeconds } from './blocks'
import type { Exercise, RoutineBlock, Side } from './routines'

/** One stretch of work inside a timed round, in seconds from the start of the round. */
export type RoundPhase = {
  exercise: Exercise
  /** Side of a timed per-side hold; null when the phase covers the whole target. */
  side: Side | null
  startsAt: number
  endsAt: number
}

function phasesOf(exercises: Exercise[], changeSeconds: number): RoundPhase[] {
  const phases: RoundPhase[] = []
  let at = 0

  exercises.forEach((exercise, index) => {
    if (index > 0) {
      at += changeSeconds
    }

    // Reps are counted by the user, so both sides share one phase. A hold needs a signal to switch.
    const switches = exercise.perSide && exercise.target.metric === 'time'
    const sides: (Side | null)[] = switches ? ['left', 'right'] : [null]
    const seconds = exerciseSeconds(exercise) / sides.length

    for (const side of sides) {
      phases.push({ exercise, side, startsAt: at, endsAt: at + seconds })
      at += seconds
    }
  })

  return phases
}

/**
 * How a timed round is called out exercise by exercise: a circuit with time to change
 * stations, or a set that holds each side. Null when the round is one stretch at the
 * user's own pace (a superset, a complex) or its clock is too short for the work.
 */
export function blockRoundPhases(block: RoutineBlock): RoundPhase[] | null {
  let phases: RoundPhase[] = []
  let roundSeconds = 0

  if (
    block.kind === 'circuit' &&
    block.roundDurationSeconds !== null &&
    block.restBetweenExercisesSeconds > 0
  ) {
    phases = phasesOf(block.exercises, block.restBetweenExercisesSeconds)
    roundSeconds = block.roundDurationSeconds
  } else if (block.kind === 'sets' && block.setDurationSeconds !== null) {
    phases = phasesOf([block.exercise], 0)
    roundSeconds = block.setDurationSeconds
  }

  const last = phases.at(-1)
  return last && phases.length > 1 && last.endsAt <= roundSeconds ? phases : null
}

export type PhasePosition = {
  /** The phase under way, or the last one done while changing or resting. */
  index: number
  working: boolean
  /** Seconds from the start of the round to the next change; null in the rest after the last phase. */
  changesAt: number | null
}

export function phaseAt(phases: RoundPhase[], elapsedSeconds: number): PhasePosition {
  const next = phases.findIndex((phase) => phase.startsAt > elapsedSeconds)
  const index = Math.max(0, (next === -1 ? phases.length : next) - 1)
  const working = elapsedSeconds < (phases[index]?.endsAt ?? 0)

  return {
    index,
    working,
    changesAt: (working ? phases[index]?.endsAt : phases[index + 1]?.startsAt) ?? null,
  }
}
