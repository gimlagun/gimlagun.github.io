// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import type { Block, Format } from './blockModel'
import { isBlock } from './blockValidation'

const formats: Format[] = [
  { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 60 },
  { kind: 'timed', rounds: 3, workSeconds: 30, restSeconds: 10, restBetweenRounds: null },
  { kind: 'every', rounds: 3, seconds: 60, per: 'round', restBetweenRounds: 0 },
  { kind: 'amrap', seconds: 600 },
  { kind: 'forTime', rounds: 3, capSeconds: null },
]

const valid = (format: Format): Block => createBlock(format)

describe('isBlock', () => {
  it.each(formats)('accepts a $kind block', (format) => {
    expect(isBlock(valid(format))).toBe(true)
  })

  it('accepts ranges, rpe, weight 0 and one target per round', () => {
    const block = createBlock(formats[0] as Format, {
      readySeconds: 0,
      exercises: [
        createExercise({
          sides: 'alternating',
          targets: [
            createTarget({ value: { min: 5, max: null }, weightKg: 0, rpe: 8 }),
            createTarget({ value: { min: 5, max: 8 } }),
            createTarget({ value: null }),
          ],
        }),
      ],
    })
    expect(isBlock(block)).toBe(true)
  })

  it('rejects broken values', () => {
    const base = valid(formats[0] as Format)
    const bad: unknown[] = [
      null,
      'x',
      { ...base, id: 3 },
      { ...base, format: { kind: 'other' } },
      {
        ...base,
        format: { kind: 'untilDone', rounds: 0, restBetweenExercises: 0, restBetweenRounds: 0 },
      },
      {
        ...base,
        format: { kind: 'untilDone', rounds: 1, restBetweenExercises: -1, restBetweenRounds: 0 },
      },
      {
        ...base,
        format: {
          kind: 'untilDone',
          rounds: Infinity,
          restBetweenExercises: 0,
          restBetweenRounds: 0,
        },
      },
      { ...valid(formats[3] as Format), format: { kind: 'amrap', seconds: 0 } },
      { ...valid(formats[1] as Format), format: { ...(formats[1] as object), workSeconds: 0 } },
      { ...base, exercises: [] },
      { ...base, exercises: [base.exercises[0], base.exercises[0]] },
      { ...base, repeat: { times: 0, restSeconds: 0 } },
      { ...base, readySeconds: -1 },
      { ...base, readySeconds: undefined },
      { ...base, exercises: [{ ...createExercise(), sides: 'both' }] },
      { ...base, exercises: [createExercise({ targets: [] })] },
      { ...base, exercises: [createExercise({ targets: [createTarget(), createTarget()] })] },
      { ...base, exercises: [createExercise({ targets: [createTarget({ rpe: 11 })] })] },
      { ...base, exercises: [createExercise({ targets: [createTarget({ rpe: 0 })] })] },
      { ...base, exercises: [createExercise({ targets: [createTarget({ weightKg: -1 })] })] },
      {
        ...base,
        exercises: [createExercise({ targets: [createTarget({ value: { min: 8, max: 5 } })] })],
      },
      {
        ...base,
        exercises: [createExercise({ targets: [createTarget({ value: { min: -1, max: null } })] })],
      },
    ]
    for (const value of bad) {
      expect(isBlock(value)).toBe(false)
    }
  })

  it('wants exactly one target in an amrap', () => {
    const two = createBlock(formats[3] as Format, {
      exercises: [createExercise({ targets: [createTarget(), createTarget({ value: 5 })] })],
    })
    expect(isBlock(two)).toBe(false)
  })
})
