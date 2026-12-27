// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  blockEntryKeys,
  blockEntryLengths,
  blockEstimatedSeconds,
  blockTransitionSeconds,
  blockExercises,
  blockIsEmpty,
  blockKindIds,
  blockOccurrences,
  blockSpecs,
  blockTotalEntries,
  createAmrapBlock,
  createCircuitBlock,
  createEmomBlock,
  createForTimeBlock,
  createIntervalBlock,
  createLadderBlock,
  createSetsBlock,
  entryOccurrence,
  entrySide,
  exerciseSides,
  isBlockKind,
  routineEstimatedSeconds,
  routineTotalSets,
  sessionTotalSets,
  targetSeconds,
} from './blocks'
import { catalogExerciseRef, createExercise, type Routine, type WorkoutSession } from './routines'

describe('block registry', () => {
  it('creates every kind with its own discriminant and an id', () => {
    for (const kind of blockKindIds) {
      const block = blockSpecs[kind].create()
      expect(block.kind).toBe(kind)
      expect(block.id).not.toBe('')
    }
  })

  it('recognizes known kinds only', () => {
    for (const kind of blockKindIds) {
      expect(isBlockKind(kind)).toBe(true)
    }
    expect(isBlockKind('tabata')).toBe(false)
  })

  it('derives exercises, occurrences and entry counts per kind', () => {
    const cases = blockKindIds.map((kind) => {
      const block = blockSpecs[kind].create()
      return {
        kind,
        exercises: blockExercises(block).length,
        occurrences: blockOccurrences(block),
        entries: blockEntryKeys(block).length,
        total: blockTotalEntries(block),
      }
    })

    expect(cases).toEqual([
      { kind: 'sets', exercises: 1, occurrences: 3, entries: 1, total: 3 },
      { kind: 'circuit', exercises: 1, occurrences: 3, entries: 1, total: 3 },
      { kind: 'interval', exercises: 0, occurrences: 8, entries: 1, total: 8 },
      { kind: 'amrap', exercises: 1, occurrences: 0, entries: 1, total: 0 },
      { kind: 'emom', exercises: 1, occurrences: 10, entries: 1, total: 10 },
      { kind: 'ladder', exercises: 1, occurrences: 3, entries: 1, total: 3 },
      { kind: 'forTime', exercises: 1, occurrences: 1, entries: 1, total: 1 },
    ])
  })

  it('counts every exercise in multi-exercise blocks', () => {
    const exercises = [createExercise(), createExercise()]

    const circuit = createCircuitBlock({ exercises, rounds: 3 })
    expect(blockTotalEntries(circuit)).toBe(6)

    const emom = createEmomBlock({ exercises, rounds: 4 })
    expect(blockTotalEntries(emom)).toBe(8)

    const ladder = createLadderBlock({ exercises, scheme: [21, 15, 9] })
    expect(blockTotalEntries(ladder)).toBe(6)

    const forTime = createForTimeBlock({ exercises, rounds: 2 })
    expect(blockTotalEntries(forTime)).toBe(4)
  })

  it('doubles entries for per-side exercises', () => {
    const exercise = createExercise({ perSide: true })
    const sets = createSetsBlock({ exercise, sets: 3 })
    const circuit = createCircuitBlock({ exercises: [exercise, createExercise()], rounds: 2 })

    expect(exerciseSides(exercise)).toBe(2)
    expect(blockTotalEntries(sets)).toBe(6)
    expect(blockEntryLengths(sets)).toEqual({ [exercise.id]: 6 })
    expect(blockEntryLengths(circuit)).toMatchObject({
      [exercise.id]: 4,
      [circuit.exercises[1]?.id ?? '']: 2,
    })
  })

  it('alternates entries between the left and right side', () => {
    const exercise = createExercise({ perSide: true })

    expect([0, 1, 2, 3].map((index) => entrySide(exercise, index))).toEqual([
      'left',
      'right',
      'left',
      'right',
    ])
    expect([0, 1, 2, 3].map((index) => entryOccurrence(exercise, index))).toEqual([0, 0, 1, 1])
    expect(entrySide(createExercise(), 1)).toBeNull()
  })

  it('only treats exercise blocks without exercises as empty', () => {
    const interval = createIntervalBlock()
    expect(blockIsEmpty(interval)).toBe(false)

    const circuit = createCircuitBlock({ exercises: [] })
    expect(blockIsEmpty(circuit)).toBe(true)
  })

  it('totals sets for routines and sessions from the same prescription', () => {
    const routine: Routine = {
      id: 'routine-1',
      name: 'Mixed',
      description: '',
      blocks: [blockSpecs.sets.create(), blockSpecs.interval.create(), blockSpecs.amrap.create()],
      libraryRoutineId: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    const session: WorkoutSession = {
      id: 'session-1',
      routineId: routine.id,
      routineName: routine.name,
      startedAt: '2026-01-01T00:00:00.000Z',
      finishedAt: '2026-01-01T01:00:00.000Z',
      durationSeconds: 3600,
      plan: null,
      prescription: routine.blocks,
      items: [],
      notes: '',
    }

    expect(routineTotalSets(routine)).toBe(11)
    expect(sessionTotalSets(session)).toBe(11)
  })
})

describe('time estimates', () => {
  it('estimates work from the clock when a target has one', () => {
    expect(targetSeconds({ metric: 'time', value: 90 })).toBe(90)
    expect(targetSeconds({ metric: 'reps', value: 10 })).toBe(40)
    expect(targetSeconds({ metric: 'distance', value: 1000 })).toBe(360)
    expect(targetSeconds({ metric: 'distance', value: 1000 }, 0.15)).toBe(150)
    expect(targetSeconds({ metric: 'calories', value: 10 })).toBe(40)
  })

  it('uses the catalog pace for distance exercises', () => {
    const rowing = createExercise({
      ref: catalogExerciseRef('rowing'),
      target: { metric: 'distance', value: 1000, weightKg: null },
    })
    const custom = createExercise({ target: { metric: 'distance', value: 1000, weightKg: null } })

    expect(blockEstimatedSeconds(createSetsBlock({ exercise: rowing, sets: 1 }))).toBe(285) // 270 + 15
    expect(blockEstimatedSeconds(createSetsBlock({ exercise: custom, sets: 1 }))).toBe(375) // 360 + 15
  })

  it('adds setup to every set and rest between sets and rounds', () => {
    const exercise = createExercise({ target: { metric: 'time', value: 40, weightKg: null } })
    const sets = createSetsBlock({ exercise, sets: 3, restSeconds: 60 })
    expect(blockEstimatedSeconds(sets)).toBe(285) // 3 × (40 + 15) + 2 × 60
    const interval = createIntervalBlock({
      rounds: 4,
      work: { metric: 'time', value: 30 },
      restSeconds: 15,
    })
    expect(blockEstimatedSeconds(interval)).toBe(165) // 4 × 30 + 3 × 15

    const circuit = createCircuitBlock({
      exercises: [exercise, exercise],
      rounds: 2,
      restBetweenExercisesSeconds: 20,
      restBetweenRoundsSeconds: 60,
      roundDurationSeconds: null,
    })
    expect(blockEstimatedSeconds(circuit)).toBe(260) // 2 × (80 + 20) + 60
    expect(blockEstimatedSeconds({ ...circuit, restBetweenExercisesSeconds: 0 })).toBe(240) // 10 s transitions
  })

  it('counts warm-up sets with their rest in the estimate but not in the entries', () => {
    const block = createSetsBlock({
      sets: 2,
      warmup: [
        { value: 10, weightKg: 20 },
        { value: 8, weightKg: 30 },
      ],
      exercise: createExercise({ target: { metric: 'reps', value: 10, weightKg: 40 } }),
    })

    expect(blockTotalEntries(block)).toBe(2)
    expect(blockEstimatedSeconds(block)).toBe(422) // (40 + 75) + (32 + 75) warm-up, 2 × 55, 90 rest
  })

  it('uses the block clock for timed rounds, AMRAP and EMOM', () => {
    const circuit = createCircuitBlock({
      rounds: 3,
      roundDurationSeconds: 120,
      restBetweenRoundsSeconds: 30,
    })
    expect(blockEstimatedSeconds(circuit)).toBe(420) // 3 × 120 + 2 × 30
    expect(blockEstimatedSeconds(createAmrapBlock({ durationSeconds: 600 }))).toBe(600)
    expect(blockEstimatedSeconds(createEmomBlock({ rounds: 5, everySeconds: 60 }))).toBe(300)

    const timedSets = createSetsBlock({ sets: 3, restSeconds: 60, setDurationSeconds: 20 })
    expect(blockEstimatedSeconds(timedSets)).toBe(180) // 3 × 20 + 2 × 60
  })

  it('rests between ladder rungs and plans for-time work up to the cap', () => {
    const exercise = createExercise({ target: { metric: 'reps', value: 10, weightKg: null } })
    const ladder = createLadderBlock({ exercises: [exercise], scheme: [10, 5] })
    expect(blockEstimatedSeconds(ladder)).toBe(90) // 10 × 4 + 5 × 4 + 30

    const forTime = createForTimeBlock({ exercises: [exercise, exercise], rounds: 2 })
    expect(blockEstimatedSeconds(forTime)).toBe(160)
    expect(blockEstimatedSeconds({ ...forTime, timeCapSeconds: 600 })).toBe(600)
  })

  it('counts both sides in per-side work', () => {
    const exercise = createExercise({
      perSide: true,
      target: { metric: 'time', value: 40, weightKg: null },
    })
    const sets = createSetsBlock({ exercise, sets: 3, restSeconds: 60 })

    expect(blockEstimatedSeconds(sets)).toBe(405) // 3 × (2 × 40 + 15) + 2 × 60
    // One clock covers both sides of a timed set.
    expect(blockEstimatedSeconds({ ...sets, setDurationSeconds: 90 })).toBe(390) // 3 × 90 + 2 × 60
  })

  it('starts the changeover in the time left on the clock of a timed block', () => {
    const exercise = createExercise({ target: { metric: 'reps', value: 10, weightKg: null } })
    const timed = (seconds: number) =>
      routineEstimatedSeconds({
        blocks: [
          createSetsBlock({ exercise, sets: 2, restSeconds: 0, setDurationSeconds: seconds }),
        ],
      })

    expect(timed(40)).toBe(140) // 2 × 40 + 60
    expect(timed(60)).toBe(160) // 2 × 60 + 60 - 20
    expect(timed(120)).toBe(240) // the last window covers it
  })

  it('totals every block of a routine with a changeover per block', () => {
    const routine = {
      blocks: [
        createAmrapBlock({ durationSeconds: 600 }),
        createEmomBlock({ rounds: 10, everySeconds: 60 }),
      ],
    }
    expect(routineEstimatedSeconds(routine)).toBe(1300) // 600 + 600 + 60 + 60 - 20 left in the last minute
  })
})

describe('changing blocks', () => {
  const lift = (catalogId: string, overrides = {}) =>
    createSetsBlock({
      exercise: createExercise({
        ref: { source: 'catalog', catalogId, name: null },
        target: { metric: 'reps', value: 10, weightKg: null },
      }),
      sets: 3,
      restSeconds: 0,
      setDurationSeconds: 60,
      ...overrides,
    })
  const work = (seconds: number) =>
    createIntervalBlock({ work: { metric: 'time', value: seconds }, rounds: 8, restSeconds: 10 })

  it('goes on alone when there is nothing to fetch', () => {
    // The last window leaves 20 s of the 60 s changeover.
    expect(blockTransitionSeconds(lift('air-squat'), lift('push-up'))).toBe(40)
    expect(blockTransitionSeconds(lift('goblet-squat'), lift('push-up'))).toBe(40)
    expect(blockTransitionSeconds(lift('pull-up'), lift('hanging-leg-raise'))).toBe(40)
    expect(blockTransitionSeconds(work(20), work(20))).toBe(60)
  })

  it('always leaves a moment to see what comes next', () => {
    const long = lift('air-squat', { setDurationSeconds: 180 })
    expect(blockTransitionSeconds(long, lift('push-up'))).toBe(10)
  })

  it('waits when equipment has to be fetched or loaded, or a warm-up done', () => {
    expect(blockTransitionSeconds(lift('push-up'), lift('goblet-squat'))).toBeNull()
    expect(blockTransitionSeconds(lift('back-squat'), lift('front-squat'))).toBeNull()
    expect(blockTransitionSeconds(lift('leg-extension'), lift('leg-curl'))).toBeNull()
    const warm = lift('push-up', { warmup: [{ value: 5, weightKg: null }] })
    expect(blockTransitionSeconds(lift('air-squat'), warm)).toBeNull()
  })

  it('waits when it cannot know what the block needs, or a block has no clock', () => {
    const custom = createSetsBlock({ setDurationSeconds: 60 })
    expect(blockTransitionSeconds(lift('air-squat'), custom)).toBeNull()
    expect(blockTransitionSeconds(lift('air-squat'), work(60))).toBeNull()
    const untimed = lift('push-up', { setDurationSeconds: null })
    expect(blockTransitionSeconds(lift('air-squat'), untimed)).toBeNull()
    expect(blockTransitionSeconds(untimed, lift('air-squat'))).toBeNull()
  })
})
