import { describe, expect, it } from 'vitest'
import { createBlock, createExercise, createFormat, createTarget } from './blockHelpers'
import type { Block, Exercise, Format } from './blockModel'
import { MAX_SETS, MAX_TARGET_VALUE, MAX_WEIGHT_KG } from './limits'
import { catalogExerciseRef, customExerciseRef } from './routines'
import {
  ADD_BLOCK_ID,
  ROUTINE_NAME_ID,
  addExerciseId,
  blockPrescription,
  blockTitle,
  exerciseNameId,
  exerciseAmountId,
  exerciseTargetsId,
  routineFormError,
  sanitizeBlock,
} from './routineForm'

const squat = (overrides: Partial<Exercise> = {}) =>
  createExercise({ id: 'e', ref: customExerciseRef('Squat'), ...overrides })

const untilDone = (rounds: number): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds: 60,
})

const block = (format: Format, exercises: Exercise[] = [squat()], id = 'b') =>
  createBlock(format, { id, exercises })

describe('routineFormError', () => {
  const form = (blocks: Block[], name = 'Legs') => ({ name, blocks })

  it('asks for a name, then for a block, then for what each block needs', () => {
    expect(routineFormError(form([block(untilDone(3))], ' '), 'en')).toEqual({
      fieldId: ROUTINE_NAME_ID,
      blockId: null,
      messageKey: 'editor.errorName',
    })
    expect(routineFormError(form([]), 'en')).toEqual({
      fieldId: ADD_BLOCK_ID,
      blockId: null,
      messageKey: 'editor.errorExercises',
    })
    expect(routineFormError(form([block(untilDone(3))]), 'en')).toBeNull()
    expect(routineFormError(form([block(untilDone(3), [])]), 'en')).toEqual({
      fieldId: addExerciseId('b'),
      blockId: 'b',
      messageKey: 'editor.errorExercises',
    })

    const unnamed = squat({ ref: customExerciseRef(' ') })
    expect(routineFormError(form([block(untilDone(3), [unnamed])]), 'en')).toEqual({
      fieldId: exerciseNameId({ id: 'b' }, unnamed),
      blockId: 'b',
      messageKey: 'editor.errorExerciseName',
    })
  })

  it('wants one target, or one for every round', () => {
    const targets = (count: number) =>
      squat({ targets: Array.from({ length: count }, () => createTarget()) })

    expect(routineFormError(form([block(untilDone(3), [targets(1)])]), 'en')).toBeNull()
    expect(routineFormError(form([block(untilDone(3), [targets(3)])]), 'en')).toBeNull()
    expect(routineFormError(form([block(untilDone(3), [targets(2)])]), 'en')).toEqual({
      fieldId: exerciseTargetsId({ id: 'b' }, { id: 'e' }),
      blockId: 'b',
      messageKey: 'editor.errorTargets',
    })
    // An AMRAP has no rounds to count: one target.
    expect(
      routineFormError(form([block({ kind: 'amrap', seconds: 600 }, [targets(2)])]), 'en'),
    ).toEqual(expect.objectContaining({ messageKey: 'editor.errorTargets' }))
  })

  it('wants a range to go up, and lets one stay open', () => {
    const range = (min: number, max: number | null) =>
      squat({ targets: [createTarget({ value: { min, max } })] })

    expect(routineFormError(form([block(untilDone(3), [range(6, 10)])]), 'en')).toBeNull()
    expect(routineFormError(form([block(untilDone(3), [range(6, 6)])]), 'en')).toBeNull()
    expect(routineFormError(form([block(untilDone(3), [range(5, null)])]), 'en')).toBeNull()
    expect(routineFormError(form([block(untilDone(3), [range(10, 6)])]), 'en')).toEqual({
      fieldId: exerciseAmountId({ id: 'b' }, { id: 'e' }),
      blockId: 'b',
      messageKey: 'editor.errorRange',
    })
  })

  it('wants every exercise id once in the whole routine', () => {
    const twin = squat({ id: 'twin' })
    expect(
      routineFormError(form([block(untilDone(3), [twin, squat({ id: 'twin' })])]), 'en'),
    ).toEqual(expect.objectContaining({ messageKey: 'editor.errorExerciseId' }))
    expect(
      routineFormError(
        form([
          block(untilDone(3), [twin], 'one'),
          block(untilDone(3), [squat({ id: 'twin' })], 'two'),
        ]),
        'en',
      ),
    ).toEqual(expect.objectContaining({ blockId: 'two', messageKey: 'editor.errorExerciseId' }))
  })
})

describe('sanitizeBlock', () => {
  it('rounds the rounds and keeps every number finite and within limits', () => {
    const clean = sanitizeBlock(
      block(
        { kind: 'untilDone', rounds: 2.5, restBetweenExercises: Infinity, restBetweenRounds: -4 },
        [squat({ targets: [createTarget({ value: Infinity, weightKg: Infinity, rpe: 99 })] })],
      ),
    )

    expect(clean.format).toEqual({
      kind: 'untilDone',
      rounds: 3,
      restBetweenExercises: 0,
      restBetweenRounds: 0,
    })
    expect(clean.exercises[0]?.targets).toEqual([
      { metric: 'reps', value: 1, weightKg: null, rpe: 10 },
    ])
    expect(clean.exercises[0]?.warmup).toEqual([])
  })

  it('caps rounds, targets, weights and effort', () => {
    const clean = sanitizeBlock({
      ...block(untilDone(1_000_000), [
        squat({ targets: [createTarget({ value: 1e9, weightKg: 1e9, rpe: 11 })] }),
      ]),
      repeat: { times: 1e9, restSeconds: 1e9 },
    })

    expect(clean.format).toMatchObject({ rounds: MAX_SETS })
    expect(clean.repeat).toEqual({ times: MAX_SETS, restSeconds: 86_400 })
    expect(clean.exercises[0]?.targets[0]).toMatchObject({
      value: MAX_TARGET_VALUE,
      weightKg: MAX_WEIGHT_KG,
      rpe: 10,
    })
  })

  it('keeps ranges and open amounts in order', () => {
    const clean = (value: Parameters<typeof createTarget>[0] extends infer T ? T : never) =>
      sanitizeBlock(block(untilDone(1), [squat({ targets: [createTarget(value)] })])).exercises[0]
        ?.targets[0]?.value

    expect(clean({ value: { min: 6.4, max: 10 } })).toEqual({ min: 6, max: 10 })
    expect(clean({ value: { min: 8, max: 3 } })).toEqual({ min: 8, max: 8 })
    expect(clean({ value: { min: 5, max: null } })).toEqual({ min: 5, max: null })
    expect(clean({ metric: 'time', value: null })).toBeNull()
    expect(clean({ value: { min: Infinity, max: NaN } })).toEqual({ min: 1, max: 1 })
    expect(clean({ value: { min: 1e9, max: 1e10 } })).toEqual({
      min: MAX_TARGET_VALUE,
      max: MAX_TARGET_VALUE,
    })
  })

  it('keeps one target or one per round, collapsing equal ones', () => {
    const many = (count: number, same: boolean) =>
      squat({
        targets: Array.from({ length: count }, (_, at) =>
          createTarget({ value: same ? 5 : 5 + at }),
        ),
      })
    const targets = (rounds: number, exercise: Exercise) =>
      sanitizeBlock(block(untilDone(rounds), [exercise])).exercises[0]?.targets ?? []

    expect(targets(3, many(3, false))).toHaveLength(3)
    expect(targets(3, many(3, true))).toHaveLength(1)
    expect(targets(2, many(5, false))).toHaveLength(2)
    expect(targets(4, many(2, false))).toHaveLength(4)
    expect(targets(1, many(3, false))).toHaveLength(1)
  })

  it('drops warm-up sets from an exercise that does not take them', () => {
    const warmup = [{ value: 5, weightKg: null }]
    const clean = (id: string) =>
      sanitizeBlock(
        block(untilDone(3), [createExercise({ id: 'e', ref: catalogExerciseRef(id), warmup })]),
      ).exercises[0]?.warmup

    expect(clean('plank')).toEqual([])
    expect(clean('back-squat')).toEqual(warmup)
  })

  it('takes the sides of a catalog exercise from the catalog, and trims the texts', () => {
    const clean = sanitizeBlock(
      block(untilDone(3), [
        createExercise({
          id: 'e',
          ref: catalogExerciseRef('jump-lunge', '  Lunge '),
          sides: 'together',
          note: ' 3 s down ',
        }),
        createExercise({ id: 'f', ref: customExerciseRef(' Row ', ' d '), sides: 'inTurn' }),
      ]),
    )

    expect(clean.exercises[0]).toMatchObject({
      sides: 'alternating',
      note: '3 s down',
      ref: { name: 'Lunge' },
    })
    expect(clean.exercises[1]).toMatchObject({
      sides: 'inTurn',
      ref: { name: 'Row', description: 'd' },
    })
  })

  it('clamps every format and the work time of an exercise in a timed one', () => {
    const timed = sanitizeBlock(
      block({ kind: 'timed', rounds: 0, workSeconds: 0, restSeconds: -1, restBetweenRounds: 1e9 }, [
        squat({ workSeconds: 40.4 }),
      ]),
    )
    expect(timed.format).toEqual({
      kind: 'timed',
      rounds: 1,
      workSeconds: 1,
      restSeconds: 0,
      restBetweenRounds: 86_400,
    })
    expect(timed.exercises[0]?.workSeconds).toBe(40)

    const every = sanitizeBlock(
      block({ kind: 'every', rounds: 5, seconds: 2, per: 'exercise', restBetweenRounds: 0 }, [
        squat({ workSeconds: 40 }),
      ]),
    )
    expect(every.format).toMatchObject({ seconds: 10, per: 'exercise' })
    expect(every.exercises[0]?.workSeconds).toBeNull()

    expect(sanitizeBlock(block({ kind: 'amrap', seconds: 1 })).format).toEqual({
      kind: 'amrap',
      seconds: 30,
    })
    expect(sanitizeBlock(block({ kind: 'forTime', rounds: 2.6, capSeconds: 0 })).format).toEqual({
      kind: 'forTime',
      rounds: 3,
      capSeconds: null,
    })
  })

  it('keeps the time to get into position within the limit of the setting', () => {
    expect(sanitizeBlock({ ...block(untilDone(3)), readySeconds: 1000 }).readySeconds).toBe(120)
    expect(sanitizeBlock({ ...block(untilDone(3)), readySeconds: null }).readySeconds).toBeNull()
    expect(sanitizeBlock({ ...block(untilDone(3)), readySeconds: 0 }).readySeconds).toBe(0)
  })
})

describe('what a block says of itself', () => {
  const t = (key: string) => key

  it('is titled by its exercises', () => {
    const two = block(untilDone(3), [
      squat(),
      createExercise({ id: 'f', ref: catalogExerciseRef('push-up') }),
    ])
    expect(blockTitle(two, 'en')).toBe('Squat, Push-up')
    expect(blockTitle(block(untilDone(3), []), 'en')).toBe('')
  })

  it('has a prescription for each format', () => {
    const one = block(untilDone(3), [
      squat({ targets: [createTarget({ value: 5, weightKg: 60 })] }),
    ])
    expect(blockPrescription(one, 'kg', t)).toBe('3 × 5 · 60 kg')
    expect(blockPrescription({ ...one, repeat: { times: 2, restSeconds: 30 } }, 'kg', t)).toBe(
      '2 × (3 × 5 · 60 kg)',
    )
    expect(
      blockPrescription(
        block(untilDone(3), [squat({ targets: [createTarget({ value: { min: 8, max: 12 } })] })]),
        'kg',
        t,
      ),
    ).toBe('3 × 8–12')
    const differing = [8, { min: 6, max: null }, null].map((value) => createTarget({ value }))
    const text = blockPrescription(block(untilDone(3), [squat({ targets: differing })]), 'kg', t)
    expect(text).toBe('8 · 6+ · workout.openTarget')
    expect(blockPrescription(block(untilDone(3), [squat(), squat({ id: 'g' })]), 'kg', t)).toBe(
      'editor.rounds: 3',
    )
    expect(
      blockPrescription(
        block({
          ...createFormat('timed'),
          kind: 'timed',
          rounds: 8,
          workSeconds: 20,
          restSeconds: 10,
          restBetweenRounds: null,
        }),
        'kg',
        t,
      ),
    ).toBe('8 × 20 s')
    expect(blockPrescription(block({ kind: 'amrap', seconds: 720 }), 'kg', t)).toBe('12 min')
    expect(blockPrescription(block(createFormat('forTime')), 'kg', t)).toBe('editor.rounds: 1')
    // Several exercises in a minute is an EMOM: it says its window. One exercise on a window
    // is sets, and says its amount.
    expect(
      blockPrescription(block(createFormat('every'), [squat(), squat({ id: 'g' })]), 'kg', t),
    ).toBe('10 × 1 min')
    expect(blockPrescription(block(createFormat('every')), 'kg', t)).toBe('10 × 10')
  })
})
