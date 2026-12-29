import type { Block, Exercise } from './blockModel'
import { normalizeTargets, targetForRound } from './blockHelpers'

/**
 * The exercise with a target for each of `rounds`: one target stays one, and a target per round
 * gains copies of the last one or loses the ones past the end.
 */
function forRounds(exercise: Exercise, rounds: number): Exercise {
  const targets =
    exercise.targets.length === 1
      ? exercise.targets
      : Array.from({ length: rounds }, (_, round) => targetForRound(exercise, round))
  return normalizeTargets({ ...exercise, targets }, rounds)
}

/** The block with another number of rounds in its format, keeping its targets valid. */
export function withRounds(block: Block, rounds: number): Block {
  const { format } = block
  if (format.kind === 'amrap' || format.rounds === rounds) {
    return block
  }

  return {
    ...block,
    format: { ...format, rounds },
    exercises: block.exercises.map((exercise) => forRounds(exercise, rounds)),
  }
}
