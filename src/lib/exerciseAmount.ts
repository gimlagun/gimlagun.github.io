import type { Block, Exercise } from './blockModel'
import { amountTop, targetForRound, workSecondsOf } from './blockHelpers'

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
