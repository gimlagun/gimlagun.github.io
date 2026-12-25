import { describe, expect, it } from 'vitest'
import { createLadderBlock, createSetsBlock } from './blocks'
import { MAX_SETS, MAX_TARGET_VALUE, MAX_WEIGHT_KG } from './limits'
import { catalogExerciseRef, createExercise, customExerciseRef } from './routines'
import { sanitizeBlock } from './routineForm'

const exercise = createExercise({ id: 'e', ref: customExerciseRef('Squat') })

describe('sanitizeBlock', () => {
  it('rounds sets and keeps every number finite and within limits', () => {
    const block = createSetsBlock({
      id: 'b',
      exercise: { ...exercise, target: { metric: 'reps', value: Infinity, weightKg: Infinity } },
      warmup: [{ value: 2.5, weightKg: Number.NaN }],
    })
    const clean = sanitizeBlock({ ...block, sets: 2.5, restSeconds: Infinity })

    expect(clean.kind === 'sets' && clean.sets).toBe(3)
    expect(clean.kind === 'sets' && clean.restSeconds).toBe(0)
    expect(clean.kind === 'sets' && clean.exercise.target).toEqual({
      metric: 'reps',
      value: 1,
      weightKg: null,
    })
    expect(clean.kind === 'sets' && clean.warmup).toEqual([{ value: 3, weightKg: null }])
  })

  it('drops warm-up sets from an exercise that does not take them', () => {
    const warmup = [{ value: 5, weightKg: null }]
    const clean = (id: string) =>
      sanitizeBlock(
        createSetsBlock({ exercise: createExercise({ ref: catalogExerciseRef(id) }), warmup }),
      )

    expect(clean('plank')).toMatchObject({ warmup: [] })
    expect(clean('back-squat')).toMatchObject({ warmup })
  })

  it('caps sets, targets and weights', () => {
    const block = createSetsBlock({
      id: 'b',
      exercise: { ...exercise, target: { metric: 'reps', value: 1e9, weightKg: 1e9 } },
    })
    const clean = sanitizeBlock({ ...block, sets: 1_000_000 })

    expect(clean.kind === 'sets' && clean.sets).toBe(MAX_SETS)
    expect(clean.kind === 'sets' && clean.exercise.target.value).toBe(MAX_TARGET_VALUE)
    expect(clean.kind === 'sets' && clean.exercise.target.weightKg).toBe(MAX_WEIGHT_KG)
  })

  it('limits ladder steps in number and size', () => {
    const block = createLadderBlock({ id: 'l', exercises: [exercise] })
    const clean = sanitizeBlock({
      ...block,
      scheme: [...Array.from({ length: 500 }, () => 3), Infinity],
    })

    expect(clean.kind === 'ladder' && clean.scheme).toHaveLength(MAX_SETS)
    expect(sanitizeBlock({ ...block, scheme: [Infinity, 2.5] })).toMatchObject({ scheme: [1, 3] })
  })
})
