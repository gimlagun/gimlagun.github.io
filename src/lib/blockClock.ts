import { blockEstimatedSeconds, exerciseSeconds } from './blocks'
import type { CircuitBlock, Exercise, RoutineBlock, SetsBlock } from './routines'

/** Windows end on a round number: 2:30, not 2:25. */
const windowStepSeconds = 15

function windowSeconds(seconds: number): number {
  return Math.ceil(seconds / windowStepSeconds) * windowStepSeconds
}

/**
 * A window after the work in it changed by `workAfter - workBefore`: it moves in whole steps and
 * stays round, and never ends below the new work. The same change back gives the same window.
 */
export function shiftedWindowSeconds(
  window: number,
  workBefore: number,
  workAfter: number,
): number {
  const change = workAfter - workBefore
  const step =
    Math.sign(change) * Math.round(Math.abs(change) / windowStepSeconds) * windowStepSeconds
  return Math.max(windowSeconds(workAfter), window + step)
}

/**
 * Sets run on the clock, so nobody has to tap after every set. Work and the rest
 * after it share one window: whoever is faster rests longer. Holds are already
 * timed, so they keep their own countdown and rest. A single set of reps has no
 * rest to share and stays untimed.
 */
function onTheClock(block: SetsBlock): SetsBlock {
  if (block.setDurationSeconds !== null) {
    return block
  }

  const work = exerciseSeconds(block.exercise)
  if (block.exercise.target.metric === 'time') {
    return { ...block, setDurationSeconds: work }
  }

  if (block.sets < 2) {
    return block
  }

  return { ...block, setDurationSeconds: windowSeconds(work + block.restSeconds), restSeconds: 0 }
}

/**
 * The same for a circuit: one window per round, with every rest inside it. The time to
 * change exercises stays, because the workout uses it to call out each station.
 */
function roundsOnTheClock(block: CircuitBlock): CircuitBlock {
  if (block.roundDurationSeconds !== null) {
    return block
  }

  const work = blockEstimatedSeconds({ ...block, rounds: 1 })
  return {
    ...block,
    roundDurationSeconds: windowSeconds(work + block.restBetweenRoundsSeconds),
    restBetweenRoundsSeconds: 0,
  }
}

/** Puts sets and circuits on the clock; any other kind, or a block already timed, is unchanged. */
export function blockOnTheClock(block: RoutineBlock): RoutineBlock {
  switch (block.kind) {
    case 'sets':
      return onTheClock(block)
    case 'circuit':
      return roundsOnTheClock(block)
    default:
      return block
  }
}

/**
 * Time to change exercises in a circuit. Above 0 the workout calls out each exercise by
 * the clock, which holds need (see roundPhases.ts).
 */
export function stationChangeSeconds(exercises: Exercise[]): number {
  return exercises.length > 1 && exercises.some((exercise) => exercise.target.metric === 'time')
    ? 10
    : 0
}
