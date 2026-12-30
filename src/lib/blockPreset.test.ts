import { describe, expect, it } from 'vitest'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import type { Exercise, Format } from './blockModel'
import { isBlock } from './blockValidation'
import { blockPreset, blockPresets, createPresetBlock, startingPoints } from './blockPreset'
import { catalogExerciseRef, customExerciseRef } from './routines'

const untilDone: Format = {
  kind: 'untilDone',
  rounds: 3,
  restBetweenExercises: 0,
  restBetweenRounds: 60,
}
const every = (seconds: number): Format => ({
  kind: 'every',
  rounds: 5,
  seconds,
  per: 'round',
  restBetweenRounds: 0,
})
const timed: Format = {
  kind: 'timed',
  rounds: 4,
  workSeconds: 30,
  restSeconds: 10,
  restBetweenRounds: null,
}

const named = (name: string, ...targets: ReturnType<typeof createTarget>[]): Exercise =>
  createExercise({ ref: customExerciseRef(name), ...(targets.length > 0 ? { targets } : {}) })
const catalog = (id: string, ...targets: ReturnType<typeof createTarget>[]): Exercise =>
  createExercise({ ref: catalogExerciseRef(id), ...(targets.length > 0 ? { targets } : {}) })

describe('blockPreset', () => {
  it('calls the sets of one exercise sets, with rests or on a window', () => {
    expect(blockPreset(createBlock(untilDone, { exercises: [named('Squat')] }))).toBe('sets')
    expect(blockPreset(createBlock(every(180), { exercises: [named('Squat')] }))).toBe('sets')
  })

  it('calls a hold on the clock sets, and any other effort on the clock an interval', () => {
    const hold = catalog('plank', createTarget({ metric: 'time', value: null }))
    const run = catalog('running', createTarget({ metric: 'time', value: null }))
    expect(blockPreset(createBlock(timed, { exercises: [hold] }))).toBe('sets')
    expect(blockPreset(createBlock(timed, { exercises: [run] }))).toBe('interval')
    expect(blockPreset(createBlock(timed, { exercises: [named('Sprint')] }))).toBe('interval')
  })

  it('calls a distance to cover, in cardio or free text, an interval', () => {
    const distance = createTarget({ metric: 'distance', value: 400 })
    expect(blockPreset(createBlock(untilDone, { exercises: [named('Run', distance)] }))).toBe(
      'interval',
    )
    expect(blockPreset(createBlock(untilDone, { exercises: [catalog('running', distance)] }))).toBe(
      'interval',
    )
    expect(
      blockPreset(createBlock(untilDone, { exercises: [catalog('back-squat', distance)] })),
    ).toBe('sets')
  })

  it('calls several exercises a circuit, or an EMOM when each minute asks for them', () => {
    const two = [named('Swing'), named('Burpee')]
    expect(blockPreset(createBlock(untilDone, { exercises: two }))).toBe('circuit')
    expect(blockPreset(createBlock(timed, { exercises: two }))).toBe('circuit')
    expect(blockPreset(createBlock(every(60), { exercises: two }))).toBe('emom')
    expect(blockPreset(createBlock(every(240), { exercises: two }))).toBe('circuit')
  })

  it('tells an AMRAP, a round count for time and a ladder', () => {
    expect(blockPreset(createBlock({ kind: 'amrap', seconds: 600 }))).toBe('amrap')
    const forTime: Format = { kind: 'forTime', rounds: 3, capSeconds: null }
    expect(blockPreset(createBlock(forTime))).toBe('forTime')
    const rungs = createExercise({ targets: [21, 15, 9].map((value) => createTarget({ value })) })
    expect(blockPreset(createBlock(forTime, { exercises: [rungs] }))).toBe('ladder')
  })

  it('does not depend on a repeat or on the time to get into position', () => {
    const block = createBlock(untilDone, {
      exercises: [named('Squat')],
      repeat: { times: 3, restSeconds: 30 },
      readySeconds: 5,
    })
    expect(blockPreset(block)).toBe('sets')
  })

  it('has no exercises to ask about in an empty block', () => {
    expect(blockPreset(createBlock(untilDone, { exercises: [] }))).toBe('sets')
  })
})

describe('createPresetBlock', () => {
  it.each(blockPresets)('starts a %s block that reads as one', (preset) => {
    expect(blockPreset(createPresetBlock(preset))).toBe(preset)
  })

  it('starts each one with the defaults the editor has always offered', () => {
    expect(createPresetBlock('sets').format).toMatchObject({ kind: 'untilDone', rounds: 3 })
    expect(createPresetBlock('circuit').exercises).toHaveLength(2)
    expect(createPresetBlock('interval').format).toEqual({
      kind: 'timed',
      rounds: 8,
      workSeconds: 60,
      restSeconds: 60,
      restBetweenRounds: null,
    })
    expect(createPresetBlock('amrap').format).toEqual({ kind: 'amrap', seconds: 720 })
    expect(createPresetBlock('emom').format).toMatchObject({
      kind: 'every',
      rounds: 10,
      seconds: 60,
    })
    expect(createPresetBlock('ladder').exercises[0]?.targets.map((target) => target.value)).toEqual(
      [21, 15, 9],
    )
    expect(createPresetBlock('forTime').format).toMatchObject({ kind: 'forTime', rounds: 1 })
  })

  it('stores nothing that names the preset', () => {
    expect(Object.keys(createPresetBlock('circuit')).sort()).toEqual([
      'exercises',
      'format',
      'id',
      'readySeconds',
      'repeat',
    ])
  })
})

describe('starting points', () => {
  it('offers the presets and three more, in the order of the editor', () => {
    expect(startingPoints).toEqual([
      'sets',
      'superset',
      'circuit',
      'interval',
      'tabata',
      'hiit',
      'emom',
      'amrap',
      'forTime',
      'ladder',
    ])
  })

  it.each(startingPoints)('starts a valid block from %s', (point) => {
    expect(isBlock(createPresetBlock(point))).toBe(true)
  })

  it('reads the new ones as the preset they resemble', () => {
    expect(blockPreset(createPresetBlock('superset'))).toBe('circuit')
    expect(blockPreset(createPresetBlock('tabata'))).toBe('interval')
    expect(blockPreset(createPresetBlock('hiit'))).toBe('circuit')
  })

  it('fills in the superset, the tabata and the hiit', () => {
    const superset = createPresetBlock('superset')
    expect(superset.exercises).toHaveLength(2)
    expect(superset.format).toEqual({
      kind: 'untilDone',
      rounds: 3,
      restBetweenExercises: 0,
      restBetweenRounds: 90,
    })

    const tabata = createPresetBlock('tabata')
    expect(tabata.format).toMatchObject({
      kind: 'timed',
      rounds: 8,
      workSeconds: 20,
      restSeconds: 10,
    })
    expect(tabata.exercises).toHaveLength(1)
    expect(tabata.exercises[0]?.targets[0]).toMatchObject({ metric: 'time', value: null })

    const hiit = createPresetBlock('hiit')
    expect(hiit.format).toEqual({
      kind: 'timed',
      rounds: 3,
      workSeconds: 40,
      restSeconds: 20,
      restBetweenRounds: 60,
    })
    expect(hiit.exercises).toHaveLength(3)
    expect(hiit.exercises.every((exercise) => exercise.targets[0]?.value === null)).toBe(true)
  })
})
