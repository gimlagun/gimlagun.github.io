// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { isBlock } from '../blockValidation'
import { createExercise, createIntervalBlock, createSetsBlock } from './oldFactories'
import { upgradeSharedBlocks } from './upgradeLink'

/** What a link of format 1 holds: no ids, and no null weights. */
const leaveOut = (value: unknown): unknown =>
  JSON.parse(
    JSON.stringify(value, (key, item: unknown) =>
      key === 'id' || (key === 'weightKg' && item === null) ? undefined : item,
    ),
  )

describe('upgradeSharedBlocks', () => {
  it('completes, checks and converts the blocks of a link', () => {
    const blocks = [
      createSetsBlock({ warmup: [{ value: 5, weightKg: null }] }),
      createSetsBlock({
        exercise: createExercise({ target: { metric: 'reps', value: 5, weightKg: 40 } }),
        setDurationSeconds: 60,
      }),
      createIntervalBlock({ name: 'Run' }),
    ]
    const upgraded = upgradeSharedBlocks(leaveOut(blocks) as unknown[])

    expect(upgraded).toHaveLength(3)
    expect(upgraded?.every(isBlock)).toBe(true)
    expect(upgraded?.[0]?.exercises[0]?.targets[0]?.weightKg).toBeNull()
    expect(upgraded?.[0]?.exercises[0]?.warmup[0]?.weightKg).toBeNull()
    expect(upgraded?.[1]?.exercises[0]?.targets[0]?.weightKg).toBe(40)
    expect(new Set(upgraded?.map((block) => block.id)).size).toBe(3)
  })

  it('is null when the blocks do not fit the old rules', () => {
    expect(upgradeSharedBlocks([{ kind: 'sets' }])).toBeNull()
    expect(upgradeSharedBlocks(['text'])).toBeNull()
    expect(upgradeSharedBlocks([{ kind: 'unknown', rounds: 3 }])).toBeNull()
  })

  it('takes no blocks as no blocks', () => {
    expect(upgradeSharedBlocks([])).toEqual([])
  })
})
