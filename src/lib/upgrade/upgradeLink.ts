import type { Block } from '../blockModel'
import { isBlock } from '../blockValidation'
import { createId } from '../routines'
import { isRecord } from '../validators'
import { isOldBlock } from './oldModel'
import { upgradeRoutine } from './upgradeRecords'

/**
 * The blocks inside a link of format 1, written with the old block model. A link leaves out ids
 * and null weights, which are put back as `routineLink.ts` does; then they are held to the old
 * rules and converted. Null when they do not fit.
 */

const withWeight = (value: unknown): unknown =>
  isRecord(value) ? { ...value, weightKg: value.weightKg ?? null } : value

const completeExercise = (value: unknown): unknown =>
  isRecord(value) ? { ...value, id: createId(), target: withWeight(value.target) } : value

function completeBlock(value: unknown): unknown {
  if (!isRecord(value)) {
    return value
  }

  return {
    ...value,
    id: createId(),
    ...('exercise' in value ? { exercise: completeExercise(value.exercise) } : {}),
    ...(Array.isArray(value.exercises) ? { exercises: value.exercises.map(completeExercise) } : {}),
    ...(Array.isArray(value.warmup) ? { warmup: value.warmup.map(withWeight) } : {}),
  }
}

export function upgradeSharedBlocks(blocks: unknown[]): Block[] | null {
  const completed = blocks.map(completeBlock)
  if (!completed.every(isOldBlock)) {
    return null
  }

  // A routine around the blocks, so they take the same road as a stored one.
  const routine = upgradeRoutine({
    id: 'link',
    name: 'link',
    description: '',
    blocks: completed,
    libraryRoutineId: null,
    createdAt: '1970-01-01T00:00:00.000Z',
    updatedAt: '1970-01-01T00:00:00.000Z',
  })

  return routine && routine.blocks.every(isBlock) ? routine.blocks : null
}
