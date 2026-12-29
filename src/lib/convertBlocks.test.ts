// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { exerciseCatalogById } from '@/data/exercises'
import { SIDE_CHANGE_SECONDS, entryCount } from './blockHelpers'
import { isBlock } from './blockValidation'
import {
  createAmrapBlock,
  createCircuitBlock,
  createEmomBlock,
  createExercise,
  createForTimeBlock,
  createIntervalBlock,
  createLadderBlock,
  createSetsBlock,
} from './upgrade/oldFactories'
import {
  blockOccurrences,
  blockTotalEntries,
  type Exercise,
  type RoutineBlock,
} from './upgrade/oldModel'
import { alternatingExerciseIds } from './exerciseRef'
import { convertBlock, convertBlocks, convertExercise } from './convertBlocks'
import { catalogExerciseRef, customExerciseRef } from './routines'
import { libraryAsSaved } from './upgrade/fixtures'

const exercise = (
  id: string,
  metric: 'reps' | 'time' | 'distance' | 'calories',
  value: number,
  perSide = false,
  weightKg: number | null = null,
): Exercise =>
  createExercise({ id, ref: customExerciseRef(id), target: { metric, value, weightKg }, perSide })

describe('convertExercise', () => {
  it('maps sides', () => {
    expect(convertExercise(exercise('a', 'reps', 5)).sides).toBe('together')
    expect(convertExercise(exercise('a', 'reps', 5, true)).sides).toBe('inTurn')
    for (const catalogId of alternatingExerciseIds) {
      const old = createExercise({ id: 'x', ref: catalogExerciseRef(catalogId), perSide: true })
      expect(convertExercise(old).sides).toBe('alternating')
    }
  })

  it('keeps id and ref and adds rpe and note', () => {
    const converted = convertExercise(exercise('a', 'reps', 5, false, 40))
    expect(converted).toMatchObject({ id: 'a', note: '', warmup: [], workSeconds: null })
    expect(converted.targets).toEqual([{ metric: 'reps', value: 5, weightKg: 40, rpe: null }])
  })
})

describe('sets', () => {
  it('without a clock is untilDone and moves the warmup', () => {
    const old = createSetsBlock({
      id: 'b',
      exercise: exercise('e', 'reps', 8, false, 50),
      sets: 3,
      restSeconds: 90,
      warmup: [{ value: 5, weightKg: 20 }],
    })
    const block = convertBlock(old)
    expect(block.id).toBe('b')
    expect(block.format).toEqual({
      kind: 'untilDone',
      rounds: 3,
      restBetweenExercises: 0,
      restBetweenRounds: 90,
    })
    expect(block.exercises[0]?.warmup).toEqual([{ value: 5, weightKg: 20 }])
    expect(block.repeat).toEqual({ times: 1, restSeconds: 0 })
    expect(block.readySeconds).toBeNull()
  })

  it('keeps a time target without a clock', () => {
    const block = convertBlock(createSetsBlock({ exercise: exercise('e', 'time', 40) }))
    expect(block.exercises[0]?.targets[0]?.value).toBe(40)
  })

  it('timed hold together becomes timed with spare time as rest', () => {
    const block = convertBlock(
      createSetsBlock({
        sets: 3,
        restSeconds: 20,
        setDurationSeconds: 60,
        exercise: exercise('e', 'time', 45),
      }),
    )
    expect(block.format).toEqual({
      kind: 'timed',
      rounds: 3,
      workSeconds: 45,
      restSeconds: 35,
      restBetweenRounds: null,
    })
    expect(block.exercises[0]?.targets[0]?.value).toBeNull()
  })

  it('timed hold in turn takes 5 s for the change of side', () => {
    const block = convertBlock(
      createSetsBlock({
        sets: 2,
        restSeconds: 30,
        setDurationSeconds: 90,
        exercise: exercise('e', 'time', 30, true),
      }),
    )
    expect(SIDE_CHANGE_SECONDS).toBe(5)
    expect(block.format).toMatchObject({ kind: 'timed', workSeconds: 30, restSeconds: 55 })
  })

  it('caps the work to the window and never gives a negative rest', () => {
    const block = convertBlock(
      createSetsBlock({
        sets: 2,
        restSeconds: 0,
        setDurationSeconds: 40,
        exercise: exercise('e', 'time', 60, true),
      }),
    )
    expect(block.format).toMatchObject({ kind: 'timed', workSeconds: 20, restSeconds: 0 })
  })

  it('other timed sets become every, per round', () => {
    const block = convertBlock(
      createSetsBlock({
        sets: 4,
        restSeconds: 15,
        setDurationSeconds: 75,
        exercise: exercise('e', 'reps', 10),
      }),
    )
    expect(block.format).toEqual({
      kind: 'every',
      rounds: 4,
      seconds: 75,
      per: 'round',
      restBetweenRounds: 15,
    })
    expect(block.exercises[0]?.targets[0]?.value).toBe(10)
  })
})

describe('circuit', () => {
  it('without a clock is untilDone with both rests', () => {
    const block = convertBlock(
      createCircuitBlock({
        rounds: 3,
        restBetweenExercisesSeconds: 15,
        restBetweenRoundsSeconds: 60,
        exercises: [exercise('a', 'reps', 10), exercise('b', 'reps', 10)],
      }),
    )
    expect(block.format).toEqual({
      kind: 'untilDone',
      rounds: 3,
      restBetweenExercises: 15,
      restBetweenRounds: 60,
    })
  })

  it('on the clock with stations is timed, with spare time as round rest', () => {
    const block = convertBlock(
      createCircuitBlock({
        rounds: 2,
        restBetweenExercisesSeconds: 10,
        restBetweenRoundsSeconds: 45,
        roundDurationSeconds: 120,
        exercises: [exercise('a', 'time', 30), exercise('b', 'time', 30, true)],
      }),
    )
    // Work 30 + change 10 + 2 x 30 = 100 of 120: spare 20, less 5 s for the side change.
    expect(block.format).toEqual({
      kind: 'timed',
      rounds: 2,
      workSeconds: 30,
      restSeconds: 10,
      restBetweenRounds: 60,
    })
    expect(block.exercises.map((e) => e.workSeconds)).toEqual([null, null])
    expect(block.exercises.map((e) => e.targets[0]?.value)).toEqual([null, null])
  })

  it('gives an exercise that differs its own work time, and keeps rep goals', () => {
    const block = convertBlock(
      createCircuitBlock({
        rounds: 1,
        restBetweenExercisesSeconds: 10,
        restBetweenRoundsSeconds: 0,
        roundDurationSeconds: 200,
        exercises: [
          exercise('a', 'time', 30),
          exercise('b', 'time', 30),
          exercise('c', 'time', 20),
          exercise('d', 'reps', 10),
        ],
      }),
    )
    expect(block.format).toMatchObject({ kind: 'timed', workSeconds: 30 })
    expect(block.exercises.map((e) => e.workSeconds)).toEqual([null, null, 20, 40])
    expect(block.exercises[3]?.targets[0]?.value).toBe(10)
  })

  it('takes the first value on a tie', () => {
    const block = convertBlock(
      createCircuitBlock({
        restBetweenExercisesSeconds: 5,
        roundDurationSeconds: 100,
        exercises: [exercise('a', 'time', 20), exercise('b', 'time', 30)],
      }),
    )
    expect(block.format).toMatchObject({ workSeconds: 20 })
    expect(block.exercises.map((e) => e.workSeconds)).toEqual([null, 30])
  })

  it('on the clock without phases is every per round', () => {
    const block = convertBlock(
      createCircuitBlock({
        rounds: 3,
        restBetweenExercisesSeconds: 0,
        restBetweenRoundsSeconds: 20,
        roundDurationSeconds: 120,
        exercises: [exercise('a', 'reps', 10), exercise('b', 'reps', 10)],
      }),
    )
    expect(block.format).toEqual({
      kind: 'every',
      rounds: 3,
      seconds: 120,
      per: 'round',
      restBetweenRounds: 20,
    })
  })
})

describe('other kinds', () => {
  it('converts an interval by time with a custom exercise', () => {
    const block = convertBlock(
      createIntervalBlock({
        id: 'i',
        name: 'Sprints',
        rounds: 6,
        work: { metric: 'time', value: 30 },
        restSeconds: 90,
      }),
    )
    expect(block.exercises).toHaveLength(1)
    expect(block.exercises[0]).toMatchObject({
      id: 'i-exercise',
      ref: { source: 'custom', name: 'Sprints' },
      sides: 'together',
    })
    expect(block.exercises[0]?.targets).toEqual([
      { metric: 'time', value: null, weightKg: null, rpe: null },
    ])
    expect(block.format).toEqual({
      kind: 'timed',
      rounds: 6,
      workSeconds: 30,
      restSeconds: 90,
      restBetweenRounds: null,
    })
  })

  it('converts an interval by distance and keeps a catalog ref', () => {
    const entry = [...exerciseCatalogById.values()][0]
    if (!entry) {
      throw new Error('empty catalog')
    }
    const plain = convertBlock(
      createIntervalBlock({
        id: 'i',
        name: entry.name.es,
        catalogId: entry.id,
        rounds: 4,
        work: { metric: 'distance', value: 400 },
        restSeconds: 120,
      }),
    )
    expect(plain.exercises[0]?.ref).toEqual({ source: 'catalog', catalogId: entry.id, name: null })
    expect(plain.exercises[0]?.targets[0]).toMatchObject({ metric: 'distance', value: 400 })
    expect(plain.format).toEqual({
      kind: 'untilDone',
      rounds: 4,
      restBetweenExercises: 0,
      restBetweenRounds: 120,
    })
    const renamed = convertBlock(
      createIntervalBlock({ id: 'i', name: 'My own name', catalogId: entry.id }),
    )
    expect(renamed.exercises[0]?.ref).toEqual({
      source: 'catalog',
      catalogId: entry.id,
      name: 'My own name',
    })
  })

  it('converts amrap, emom and forTime', () => {
    const exercises = [exercise('a', 'reps', 5)]
    expect(convertBlock(createAmrapBlock({ durationSeconds: 600, exercises })).format).toEqual({
      kind: 'amrap',
      seconds: 600,
    })
    expect(
      convertBlock(createEmomBlock({ rounds: 8, everySeconds: 90, exercises })).format,
    ).toEqual({ kind: 'every', rounds: 8, seconds: 90, per: 'round', restBetweenRounds: 0 })
    expect(
      convertBlock(createForTimeBlock({ rounds: 3, timeCapSeconds: 900, exercises })).format,
    ).toEqual({ kind: 'forTime', rounds: 3, capSeconds: 900 })
  })

  it('converts a ladder to forTime with one target per rung', () => {
    const block = convertBlock(
      createLadderBlock({
        scheme: [21, 15, 9],
        exercises: [exercise('a', 'reps', 1, false, 30), exercise('b', 'time', 1)],
      }),
    )
    expect(block.format).toEqual({ kind: 'forTime', rounds: 3, capSeconds: null })
    expect(block.exercises[0]?.targets.map((t) => [t.metric, t.value, t.weightKg])).toEqual([
      ['reps', 21, 30],
      ['reps', 15, 30],
      ['reps', 9, 30],
    ])
    expect(block.exercises[1]?.targets[0]?.metric).toBe('time')
    const flat = convertBlock(
      createLadderBlock({ scheme: [5, 5], exercises: [exercise('a', 'reps', 1)] }),
    )
    expect(flat.exercises[0]?.targets).toHaveLength(1)
  })
})

describe('data under looser rules', () => {
  const none = () =>
    createExercise({ target: { metric: 'time', value: 0, weightKg: -1 }, perSide: true })

  it('never becomes a block the new model refuses', () => {
    const blocks: RoutineBlock[] = [
      createSetsBlock({ exercise: none(), sets: 0, restSeconds: -5 }),
      createSetsBlock({ exercise: none(), sets: 2, setDurationSeconds: 0 }),
      createSetsBlock({ sets: 2, setDurationSeconds: 0, warmup: [{ value: -1, weightKg: -1 }] }),
      createCircuitBlock({ exercises: [none(), none()], rounds: 0, roundDurationSeconds: 0 }),
      createCircuitBlock({
        exercises: [none(), none()],
        restBetweenExercisesSeconds: 10,
        roundDurationSeconds: 60,
      }),
      createIntervalBlock({ rounds: 0, work: { metric: 'time', value: 0 } }),
      createIntervalBlock({ work: { metric: 'distance', value: -1 } }),
      createAmrapBlock({ exercises: [none()], durationSeconds: 0 }),
      createEmomBlock({ exercises: [none()], rounds: 0, everySeconds: 0 }),
      createLadderBlock({ exercises: [none()], scheme: [-1, 0] }),
      createForTimeBlock({ exercises: [none()], rounds: 0, timeCapSeconds: 0 }),
    ]

    for (const block of blocks) {
      expect(isBlock(convertBlock(block)), JSON.stringify(block)).toBe(true)
    }
  })
})

describe('determinism and the library', () => {
  it('gives deeply equal output for the same input', () => {
    const old = createIntervalBlock({ name: 'Run' })
    expect(convertBlock(old)).toEqual(convertBlock(old))
    expect(convertBlocks([old])).toEqual([convertBlock(old)])
  })

  // The library as the old model had it, frozen (`upgrade/oldLibrary.json`).
  const blocks = libraryAsSaved().flatMap((routine) =>
    routine.blocks.map((block) => ({ routine: routine.id, block })),
  )

  it('converts every block of the library', () => {
    expect(blocks.length).toBeGreaterThan(300)
    for (const { routine, block: old } of blocks) {
      const block = convertBlock(old)
      expect(isBlock(block), `${routine} ${old.id}`).toBe(true)
      expect(block.id).toBe(old.id)
      if (old.kind !== 'interval') {
        const oldIds = 'exercises' in old ? old.exercises.map((e) => e.id) : [old.exercise.id]
        expect(block.exercises.map((e) => e.id)).toEqual(oldIds)
      }
      const oldExercises =
        old.kind === 'interval' ? [null] : 'exercises' in old ? old.exercises : [old.exercise]
      let expected = 0
      let halves = 0
      oldExercises.forEach((oldExercise, index) => {
        const converted = block.exercises[index]
        if (!converted) {
          throw new Error('missing exercise')
        }
        const halved = converted.sides === 'alternating'
        const old1 =
          old.kind === 'amrap' ? 0 : old.kind === 'interval' ? old.rounds : blockOccurrences(old)
        const sides = oldExercise?.perSide ? 2 : 1
        const perExercise = old1 * sides
        expect(entryCount(block, converted), `${routine} ${old.id}`).toBe(
          halved ? perExercise / 2 : perExercise,
        )
        expected += halved ? perExercise / 2 : perExercise
        halves += halved ? perExercise / 2 : 0
      })
      if (old.kind === 'interval') {
        expect(blockTotalEntries(old)).toBe(expected)
      } else {
        expect(expected).toBe(blockTotalEntries(old) - halves)
      }
    }
  })
})
