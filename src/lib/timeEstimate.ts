import type { Block, Exercise } from './blockModel'
import { targetForRound } from './blockHelpers'
import { changeoverSeconds, transitionSeconds } from './blockFlow'
import { compileTimeline } from './timeline'
import { amountSeconds, metricSeconds } from './timeAmounts'

export { amountSeconds }

/** Unracking, setting up and logging each set. */
const SET_SETUP_SECONDS = 15

/** Rest and setup after each warm-up set. */
const WARMUP_SET_OVERHEAD_SECONDS = 75

/** Moving between exercises of a round, even when no rest is prescribed. */
const MIN_BETWEEN_EXERCISES_SECONDS = 10

/** Catching breath between the rounds of a ladder. */
const LADDER_ROUND_REST_SECONDS = 30

function warmupSeconds(exercise: Exercise): number {
  const metric = exercise.targets[0]?.metric ?? 'reps'
  return exercise.warmup.reduce(
    (sum, set) => sum + metricSeconds(exercise, metric, set.value) + WARMUP_SET_OVERHEAD_SECONDS,
    0,
  )
}

function roundWork(block: Block, round: number): number {
  return block.exercises.reduce(
    (sum, exercise) => sum + amountSeconds(exercise, targetForRound(exercise, round)),
    0,
  )
}

/** Work of all the rounds of one repeat. */
function repeatWork(block: Block, rounds: number): number {
  let sum = 0
  for (let round = 0; round < rounds; round++) {
    sum += roundWork(block, round)
  }
  return sum
}

/** Clock time of a block that runs by the clock, without waiting for Start or getting ready. */
function clockSeconds(block: Block): number {
  const segments = compileTimeline([block], 0)
  const start = segments.findIndex(
    (segment) => segment.role !== 'setup' && segment.role !== 'ready',
  )
  return segments
    .slice(Math.max(0, start))
    .reduce((sum, segment) => sum + (segment.ends.by === 'clock' ? segment.ends.seconds : 0), 0)
}

/** Deliberately conservative time of a block, for fitting a routine in the time someone has. */
export function blockEstimate(block: Block): number {
  const { format, repeat } = block
  const warmup = block.exercises.reduce((sum, exercise) => sum + warmupSeconds(exercise), 0)
  const betweenRepeats = Math.max(0, repeat.times - 1) * repeat.restSeconds

  switch (format.kind) {
    case 'timed':
    case 'every':
      return warmup + clockSeconds(block)
    case 'amrap':
      return warmup + repeat.times * format.seconds + betweenRepeats
    case 'forTime': {
      if (format.capSeconds !== null) {
        return warmup + repeat.times * format.capSeconds + betweenRepeats
      }

      const laddered = block.exercises.some((exercise) => exercise.targets.length > 1)
      const rests = laddered ? Math.max(0, format.rounds - 1) * LADDER_ROUND_REST_SECONDS : 0
      return warmup + repeat.times * (repeatWork(block, format.rounds) + rests) + betweenRepeats
    }
    case 'untilDone': {
      const single = block.exercises.length === 1
      const between = single
        ? 0
        : Math.max(0, block.exercises.length - 1) *
          Math.max(MIN_BETWEEN_EXERCISES_SECONDS, format.restBetweenExercises)
      const perRepeat =
        repeatWork(block, format.rounds) +
        (single ? format.rounds * SET_SETUP_SECONDS : format.rounds * between) +
        Math.max(0, format.rounds - 1) * format.restBetweenRounds
      return warmup + repeat.times * perRepeat + betweenRepeats
    }
  }
}

/** Conservative time of a routine: its blocks, and the time to move on after each. */
export function routineEstimate(blocks: Block[]): number {
  return blocks.reduce((sum, block, index) => {
    const next = blocks[index + 1]
    const leadIn = next ? transitionSeconds(block, next) : null
    return sum + blockEstimate(block) + (leadIn ?? changeoverSeconds(block))
  }, 0)
}
