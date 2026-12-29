import { amountTop } from '@/lib/blockHelpers'
import type { Block } from '@/lib/blockModel'

/**
 * What the tests of the generators call each kind of block: the generators still write what a coach
 * would, sets, circuits and intervals, which the model holds as a format and its exercises.
 */

/** An interval is one exercise on the clock that carries a name of its own. */
export const isInterval = (block: Block | undefined): boolean =>
  block?.exercises.length === 1 &&
  block.exercises[0]?.ref.source === 'catalog' &&
  block.exercises[0].ref.name !== null

export const isRounds = (block: Block | undefined): block is Block =>
  block !== undefined && block.format.kind !== 'amrap' && block.format.kind !== 'forTime'

/** One exercise, for some rounds. */
export const isSets = (block: Block | undefined): block is Block =>
  isRounds(block) && block.exercises.length === 1 && !isInterval(block)

/** Several exercises, for some rounds. */
export const isCircuit = (block: Block | undefined): block is Block =>
  isRounds(block) && block.exercises.length > 1

export const roundsOf = (block: Block): number =>
  block.format.kind === 'amrap' ? 0 : block.format.rounds

/** What a block is, by what it holds. */
export const kindOf = (block: Block): string =>
  isInterval(block)
    ? 'interval'
    : block.format.kind === 'amrap' || block.format.kind === 'forTime'
      ? block.format.kind
      : isSets(block)
        ? 'sets'
        : 'circuit'

/** Seconds of the one exercise of a block, which easy cardio sets by time. */
export const workSeconds = (block: Block): number =>
  block.format.kind === 'timed'
    ? block.format.workSeconds
    : (amountTop(block.exercises[0]?.targets[0]?.value ?? null) ?? 0)
