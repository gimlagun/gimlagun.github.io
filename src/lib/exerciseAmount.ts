import type { Block, Exercise, Target } from './blockModel'
import { amountTop, targetForRound, workSecondsOf } from './blockHelpers'
import { blockPreset } from './blockPreset'

/**
 * The number an exercise asks for in its first round, as a stepper moves it: the top of a range,
 * and the work time of a hold on the clock, which has no amount of its own. Null when it is open.
 */
export function exerciseAmount(block: Block, exercise: Exercise): number | null {
  const first = targetForRound(exercise, 0)
  return block.format.kind === 'timed' && first.metric === 'time' && first.value === null
    ? workSecondsOf(block.format, exercise)
    : amountTop(first.value)
}

/** The exercise with the seconds of its clock as the amount of the times it leaves open. */
export function withClockTime({ format }: Block, exercise: Exercise): Exercise {
  if (format.kind !== 'timed') {
    return exercise
  }

  const seconds = workSecondsOf(format, exercise)
  const open = ({ metric, value }: Target) => metric === 'time' && value === null
  return exercise.targets.some(open)
    ? {
        ...exercise,
        targets: exercise.targets.map((target) =>
          open(target) ? { ...target, value: seconds } : target,
        ),
      }
    : exercise
}

/**
 * The exercise as the workout shows it: a hold on the clock says how long it is held, which only
 * its block knows. An interval leaves that to its own clock.
 */
export function withHoldTime(block: Block, exercise: Exercise): Exercise {
  return blockPreset(block) === 'interval' ? exercise : withClockTime(block, exercise)
}
