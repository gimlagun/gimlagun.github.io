// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  createAmrapBlock,
  createCircuitBlock,
  createEmomBlock,
  createForTimeBlock,
  createIntervalBlock,
  createLadderBlock,
  createSetsBlock,
} from './blocks'
import {
  catalogExerciseRef,
  createExercise,
  customExerciseRef,
  type Routine,
  type RoutineBlock,
  type SetEntry,
} from './routines'
import { exerciseName } from './exerciseRef'
import {
  applySessionLoads,
  buildSession,
  buildSteps,
  countDoneSets,
  initialEntries,
  isStepDone,
  stepCue,
  unrunAmraps,
  workoutProgress,
} from './workout'

const t = (key: string) => key

function routineWith(blocks: RoutineBlock[]): Routine {
  return {
    id: 'routine-1',
    name: 'Test routine',
    description: '',
    blocks,
    libraryId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function entry(overrides: Partial<SetEntry> = {}): SetEntry {
  return {
    value: overrides.value ?? 10,
    weightKg: overrides.weightKg ?? null,
    done: overrides.done ?? false,
    completedAt: overrides.completedAt ?? null,
    side: overrides.side ?? null,
    rpe: overrides.rpe ?? null,
    durationSeconds: overrides.durationSeconds ?? null,
  }
}

describe('initialEntries', () => {
  it('seeds one entry per set with the prescribed target', () => {
    const block = createSetsBlock({ sets: 2 })
    const entries = initialEntries(routineWith([block]))

    expect(entries[block.exercise.id]).toHaveLength(2)
    expect(entries[block.exercise.id]?.[0]).toEqual({
      value: block.exercise.target.value,
      weightKg: block.exercise.target.weightKg,
      done: false,
      completedAt: null,
      side: null,
      rpe: null,
      durationSeconds: null,
    })
  })

  it('seeds one left and one right entry per set for per-side work', () => {
    const block = createSetsBlock({
      sets: 2,
      exercise: createExercise({ perSide: true }),
    })
    const entries = initialEntries(routineWith([block]))

    expect(entries[block.exercise.id]?.map((item) => item.side)).toEqual([
      'left',
      'right',
      'left',
      'right',
    ])
  })

  it('keys interval rounds by block id and starts at the work value', () => {
    const block = createIntervalBlock({ rounds: 3, work: { metric: 'distance', value: 400 } })
    const entries = initialEntries(routineWith([block]))

    expect(entries[block.id]).toHaveLength(3)
    expect(entries[block.id]?.[0]?.value).toBe(400)
  })

  it('starts AMRAP with no rounds and EMOM with empty rounds', () => {
    const amrap = createAmrapBlock()
    const emom = createEmomBlock({ rounds: 4 })
    const entries = initialEntries(routineWith([amrap, emom]))

    expect(entries[amrap.id]).toEqual([])
    expect(entries[emom.id]).toHaveLength(4)
    expect(entries[emom.id]?.[0]?.value).toBeNull()
  })

  it('uses the ladder scheme as per-round targets', () => {
    const block = createLadderBlock({ scheme: [21, 15, 9] })
    const entries = initialEntries(routineWith([block]))

    expect(entries[block.exercises[0]?.id ?? '']?.map((item) => item.value)).toEqual([21, 15, 9])
  })

  it('repeats the ladder scheme for each side', () => {
    const block = createLadderBlock({
      scheme: [21, 15],
      exercises: [createExercise({ perSide: true })],
    })
    const entries = initialEntries(routineWith([block]))

    expect(entries[block.exercises[0]?.id ?? '']?.map((item) => item.value)).toEqual([
      21, 21, 15, 15,
    ])
  })

  it('seeds circuit and for-time entries per exercise and round', () => {
    const exercises = [createExercise(), createExercise()]
    const circuit = createCircuitBlock({ exercises, rounds: 2 })
    const forTime = createForTimeBlock({ exercises, rounds: 3 })
    const entries = initialEntries(routineWith([circuit, forTime]))

    for (const exercise of exercises) {
      expect(entries[exercise.id]).toHaveLength(3)
    }
  })
})

describe('applySessionLoads', () => {
  it('returns the routine untouched when no load is picked', () => {
    const routine = routineWith([createSetsBlock()])
    expect(applySessionLoads(routine, {})).toBe(routine)
  })

  it('overrides the prescribed weight per exercise across block kinds', () => {
    const sets = createSetsBlock({
      exercise: createExercise({ target: { metric: 'reps', value: 5, weightKg: 60 } }),
    })
    const circuitExercise = createExercise({
      target: { metric: 'reps', value: 8, weightKg: 20 },
    })
    const circuit = createCircuitBlock({ exercises: [circuitExercise] })
    const amrapExercise = createExercise({
      target: { metric: 'reps', value: 10, weightKg: 12 },
    })
    const amrap = createAmrapBlock({ exercises: [amrapExercise] })

    const loaded = applySessionLoads(routineWith([sets, circuit, amrap]), {
      [sets.exercise.id]: 80,
      [amrapExercise.id]: null,
    })

    const loadedSets = loaded.blocks[0]
    expect(loadedSets?.kind === 'sets' ? loadedSets.exercise.target.weightKg : undefined).toBe(80)
    const loadedCircuit = loaded.blocks[1]
    expect(
      loadedCircuit?.kind === 'circuit' ? loadedCircuit.exercises[0]?.target.weightKg : undefined,
    ).toBe(20)
    const loadedAmrap = loaded.blocks[2]
    expect(
      loadedAmrap?.kind === 'amrap' ? loadedAmrap.exercises[0]?.target.weightKg : undefined,
    ).toBeNull()

    // The source routine keeps its prescription.
    expect(sets.exercise.target.weightKg).toBe(60)
    expect(amrapExercise.target.weightKg).toBe(12)
  })
})

describe('buildSteps', () => {
  it('queues one step per set with the block rest', () => {
    const block = createSetsBlock({
      sets: 2,
      restSeconds: 45,
      exercise: createExercise({
        ref: customExerciseRef('Plank'),
        target: { metric: 'time', value: 30, weightKg: null },
      }),
    })
    const steps = buildSteps(routineWith([block]), t, 'en')

    expect(steps).toHaveLength(2)
    expect(steps[0]).toMatchObject({
      key: block.exercise.id,
      index: 0,
      label: 'Plank · workout.set 1',
      restAfterSeconds: 45,
      timerCapable: true,
    })
  })

  it('queues left then right steps and rests only after the right side', () => {
    const block = createSetsBlock({
      sets: 2,
      restSeconds: 45,
      exercise: createExercise({ ref: customExerciseRef('Side plank'), perSide: true }),
    })
    const steps = buildSteps(routineWith([block]), t, 'en')

    expect(steps.map((step) => step.index)).toEqual([0, 1, 2, 3])
    expect(steps.map((step) => step.side)).toEqual(['left', 'right', 'left', 'right'])
    expect(steps.map((step) => step.restAfterSeconds)).toEqual([0, 45, 0, 45])
    expect(steps[0]?.label).toBe('Side plank · workout.sides.left · workout.set 1')
    expect(steps[1]?.label).toBe('Side plank · workout.sides.right · workout.set 1')
  })

  it('rests between exercises and between rounds in a circuit', () => {
    const exercises = [
      createExercise({ ref: customExerciseRef('A') }),
      createExercise({ ref: customExerciseRef('B') }),
    ]
    const block = createCircuitBlock({
      exercises,
      rounds: 2,
      restBetweenExercisesSeconds: 10,
      restBetweenRoundsSeconds: 30,
    })
    const steps = buildSteps(routineWith([block]), t, 'en')

    expect(steps.map((step) => step.restAfterSeconds)).toEqual([10, 30, 10, 30])
  })

  it('removes rest when a circuit has a round duration', () => {
    const block = createCircuitBlock({ roundDurationSeconds: 180 })
    const steps = buildSteps(routineWith([block]), t, 'en')

    expect(steps.every((step) => step.restAfterSeconds === 0)).toBe(true)
  })

  it('removes rest when a set has a duration', () => {
    const block = createSetsBlock({ setDurationSeconds: 30, restSeconds: 60 })
    const steps = buildSteps(routineWith([block]), t, 'en')

    expect(steps.every((step) => step.restAfterSeconds === 0)).toBe(true)
  })

  it('marks EMOM rounds as auto-completed and queues an AMRAP as one step', () => {
    const emom = createEmomBlock({ rounds: 3 })
    const amrap = createAmrapBlock()
    const steps = buildSteps(routineWith([emom, amrap]), t, 'en')

    expect(steps).toHaveLength(4)
    expect(steps.slice(0, 3).every((step) => step.autoComplete)).toBe(true)
    expect(steps[3]).toMatchObject({ key: amrap.id, amrap: true })
  })
})

describe('countDoneSets', () => {
  it('counts done entries, weighting EMOM rounds by their exercises', () => {
    const sets = createSetsBlock({ sets: 3 })
    const emom = createEmomBlock({ rounds: 2, exercises: [createExercise(), createExercise()] })
    const entries = {
      [sets.exercise.id]: [entry({ done: true }), entry(), entry({ done: true })],
      [emom.id]: [entry({ done: true }), entry()],
    }

    expect(countDoneSets(routineWith([sets, emom]), entries)).toBe(4)
  })
})

describe('buildSession', () => {
  const startedAt = Date.parse('2026-01-01T10:00:00.000Z')
  const finishedAt = Date.parse('2026-01-01T10:30:00.000Z')
  const durationSeconds = 1800

  it('keeps only completed sets and takes the duration it is given', () => {
    const block = createSetsBlock({
      sets: 2,
      exercise: createExercise({ ref: catalogExerciseRef('bench-press') }),
    })
    const entries = {
      [block.exercise.id]: [
        entry({ value: 12, weightKg: 40, done: true, completedAt: startedAt }),
        entry({ value: 10, weightKg: 40 }),
      ],
    }
    const session = buildSession({
      blockSeconds: () => 0,
      routine: routineWith([block]),
      entries,
      startedAt,
      plan: null,
      language: 'en',
      finishedAt,
      durationSeconds,
    })

    expect(session.durationSeconds).toBe(1800)
    expect(session.prescription).toEqual([block])
    expect(session.items).toHaveLength(1)
    expect(session.items[0]).toMatchObject({
      blockId: block.id,
      exerciseName: exerciseName(block.exercise.ref, 'en'),
      catalogId: 'bench-press',
      roundIndex: 0,
      setIndex: 0,
      actual: { value: 12, weightKg: 40 },
      completedAt: new Date(startedAt).toISOString(),
    })
  })

  it('logs each side as its own item', () => {
    const block = createSetsBlock({
      sets: 2,
      exercise: createExercise({ ref: customExerciseRef('Split squat'), perSide: true }),
    })
    const entries = {
      [block.exercise.id]: [
        entry({ done: true, side: 'left' }),
        entry({ done: true, side: 'right' }),
        entry(),
        entry(),
      ],
    }
    const session = buildSession({
      blockSeconds: () => 0,
      routine: routineWith([block]),
      entries,
      startedAt,
      plan: null,
      language: 'en',
      finishedAt,
      durationSeconds,
    })

    expect(session.items.map((item) => [item.setIndex, item.side])).toEqual([
      [0, 'left'],
      [1, 'right'],
    ])
  })

  it('names interval items after the block and uses the work target', () => {
    const block = createIntervalBlock({ name: '400 m repeats', rounds: 2 })
    const entries = { [block.id]: [entry({ value: 65, done: true }), entry()] }
    const session = buildSession({
      blockSeconds: () => 0,
      routine: routineWith([block]),
      entries,
      startedAt,
      plan: null,
      language: 'en',
      finishedAt,
      durationSeconds,
    })

    expect(session.items).toHaveLength(1)
    expect(session.items[0]).toMatchObject({
      exerciseName: '400 m repeats',
      catalogId: null,
      roundIndex: 0,
      setIndex: 0,
      target: { metric: block.work.metric, value: block.work.value, weightKg: null },
    })
  })

  it('logs one item per exercise for each completed EMOM round', () => {
    const exercises = [
      createExercise({ ref: customExerciseRef('A') }),
      createExercise({ ref: customExerciseRef('B') }),
    ]
    const block = createEmomBlock({ exercises, rounds: 2 })
    const entries = { [block.id]: [entry({ done: true }), entry()] }
    const session = buildSession({
      blockSeconds: () => 0,
      routine: routineWith([block]),
      entries,
      startedAt,
      plan: null,
      language: 'en',
      finishedAt,
      durationSeconds,
    })

    expect(session.items.map((item) => item.exerciseName)).toEqual(['A', 'B'])
    expect(session.items.every((item) => item.roundIndex === 0 && item.setIndex === 0)).toBe(true)
  })

  it('logs one item per exercise and side for each completed EMOM round', () => {
    const exercises = [
      createExercise({ ref: customExerciseRef('A'), perSide: true }),
      createExercise({ ref: customExerciseRef('B') }),
    ]
    const block = createEmomBlock({ exercises, rounds: 2 })
    const entries = { [block.id]: [entry({ done: true }), entry()] }
    const session = buildSession({
      blockSeconds: () => 0,
      routine: routineWith([block]),
      entries,
      startedAt,
      plan: null,
      language: 'en',
      finishedAt,
      durationSeconds,
    })

    expect(session.items.map((item) => [item.exerciseName, item.side])).toEqual([
      ['A', 'left'],
      ['A', 'right'],
      ['B', null],
    ])
  })

  it('takes ladder targets from the scheme', () => {
    const block = createLadderBlock({ scheme: [21, 15] })
    const exercise = block.exercises[0]
    const entries = {
      [exercise?.id ?? '']: [entry(), entry({ value: 15, done: true })],
    }
    const session = buildSession({
      blockSeconds: () => 0,
      routine: routineWith([block]),
      entries,
      startedAt,
      plan: null,
      language: 'en',
      finishedAt,
      durationSeconds,
    })

    expect(session.items).toHaveLength(1)
    expect(session.items[0]).toMatchObject({
      roundIndex: 1,
      setIndex: 1,
      target: { ...exercise?.target, value: 15 },
    })
  })

  it('uses the entry index as round index for circuits and for time', () => {
    const circuit = createCircuitBlock({ rounds: 2 })
    const forTime = createForTimeBlock({ rounds: 2 })
    const entries = {
      [circuit.exercises[0]?.id ?? '']: [entry(), entry({ done: true })],
      [forTime.exercises[0]?.id ?? '']: [entry(), entry({ done: true })],
    }
    const session = buildSession({
      blockSeconds: () => 0,
      routine: routineWith([circuit, forTime]),
      entries,
      startedAt,
      plan: null,
      language: 'en',
      finishedAt,
      durationSeconds,
    })

    expect(session.items.map((item) => [item.blockId, item.roundIndex])).toEqual([
      [circuit.id, 1],
      [forTime.id, 1],
    ])
  })

  it('logs AMRAP rounds for every exercise in the block', () => {
    const exercises = [
      createExercise({ ref: customExerciseRef('A') }),
      createExercise({ ref: customExerciseRef('B') }),
    ]
    const block = createAmrapBlock({ exercises })
    const entries = { [block.id]: [entry({ done: true }), entry({ done: true })] }
    const session = buildSession({
      blockSeconds: () => 0,
      routine: routineWith([block]),
      entries,
      startedAt,
      plan: null,
      language: 'en',
      finishedAt,
      durationSeconds,
    })

    expect(session.items).toHaveLength(4)
    expect(session.items.map((item) => item.roundIndex)).toEqual([0, 0, 1, 1])
  })

  it('copies effort and elapsed time into the performed items', () => {
    const block = createSetsBlock({ sets: 1 })
    const entries = {
      [block.exercise.id]: [entry({ done: true, rpe: 8, durationSeconds: 324 })],
    }
    const session = buildSession({
      blockSeconds: () => 0,
      routine: routineWith([block]),
      entries,
      startedAt,
      plan: null,
      language: 'en',
      finishedAt,
      durationSeconds,
    })

    expect(session.items[0]?.actual).toMatchObject({ rpe: 8, durationSeconds: 324 })
    expect(session.notes).toBe('')
  })
})

describe('buildSession block times', () => {
  const startedAt = Date.parse('2026-01-01T10:00:00.000Z')
  const finishedAt = Date.parse('2026-01-01T10:30:00.000Z')

  function build(
    blocks: RoutineBlock[],
    entries: Record<string, SetEntry[]>,
    seconds: Record<string, number>,
  ) {
    return buildSession({
      blockSeconds: (id) => seconds[id] ?? 0,
      routine: routineWith(blocks),
      entries,
      startedAt,
      finishedAt,
      durationSeconds: 1800,
      plan: null,
      language: 'en',
    })
  }

  it('stores the rounded time of a finished for-time block and ladder', () => {
    const forTime = createForTimeBlock({ rounds: 2 })
    const ladder = createLadderBlock({ scheme: [2, 1] })
    const entries = initialEntries(routineWith([forTime, ladder]))
    for (const list of Object.values(entries)) {
      list.forEach((item) => {
        item.done = true
      })
    }

    const session = build([forTime, ladder], entries, { [forTime.id]: 754.6, [ladder.id]: 90 })

    expect(session.blockTimes).toEqual({ [forTime.id]: 755, [ladder.id]: 90 })
  })

  it('stores nothing for unfinished blocks or blocks that never ran', () => {
    const unfinished = createForTimeBlock({ rounds: 2 })
    const neverRan = createLadderBlock({ scheme: [2, 1] })
    const entries = initialEntries(routineWith([unfinished, neverRan]))
    const first = entries[unfinished.exercises[0]?.id ?? '']?.[0]
    if (first) {
      first.done = true
    }
    for (const exercise of neverRan.exercises) {
      entries[exercise.id]?.forEach((item) => {
        item.done = true
      })
    }

    const session = build([unfinished, neverRan], entries, { [unfinished.id]: 300 })

    expect(session.blockTimes).toBeUndefined()
    expect('blockTimes' in session).toBe(false)
  })
})

describe('buildSession duration', () => {
  it('is the training time it is given, not the span between start and finish', () => {
    const block = createSetsBlock({ sets: 1 })
    const session = buildSession({
      blockSeconds: () => 0,
      routine: routineWith([block]),
      entries: { [block.exercise.id]: [entry({ done: true, completedAt: 5 })] },
      startedAt: 0,
      finishedAt: 3_600_000,
      durationSeconds: 1500,
      plan: null,
      language: 'en',
    })

    expect(session.durationSeconds).toBe(1500)
    expect(session.finishedAt).toBe(new Date(3_600_000).toISOString())
  })
})

describe('AMRAP clocks', () => {
  const amrap = createAmrapBlock({ durationSeconds: 300 })
  const routine = routineWith([amrap])
  const step = buildSteps(routine, t, 'en')[0]

  it('read the seconds a block has run through one function', () => {
    if (!step) {
      throw new Error('No step')
    }

    expect(isStepDone(step, {}, () => 299)).toBe(false)
    expect(isStepDone(step, {}, () => 300)).toBe(true)
    expect(unrunAmraps(routine, { [amrap.id]: [] }, () => 10)).toBe(1)
    expect(unrunAmraps(routine, { [amrap.id]: [] }, () => 300)).toBe(0)
    expect(unrunAmraps(routine, { [amrap.id]: [entry()] }, () => 10)).toBe(0)
    expect(workoutProgress(routine, () => 300, 0, 0)).toBe(100)
    expect(workoutProgress(routine, () => 0, 0, 0)).toBe(0)
  })
})

describe('stepCue', () => {
  const resting = { stepId: 'a:1', doneSets: 3, resting: true }
  const working = { stepId: 'a:1', doneSets: 3, resting: false }

  it('announces the next step when rest ends', () => {
    expect(stepCue(resting, { ...resting, resting: false })).toBe('start')
  })

  it('announces a step that follows without rest', () => {
    expect(stepCue(working, { stepId: 'a:2', doneSets: 4, resting: false })).toBe('start')
  })

  it('stays quiet for the first snapshot, while resting, and on undo', () => {
    expect(stepCue(null, working)).toBeNull()
    expect(stepCue(working, { stepId: 'a:2', doneSets: 4, resting: true })).toBeNull()
    expect(stepCue({ stepId: 'a:2', doneSets: 4, resting: false }, working)).toBeNull()
  })

  it('marks the finish when the last step is done', () => {
    expect(stepCue(working, { stepId: null, doneSets: 4, resting: false })).toBe('finish')
  })
})
