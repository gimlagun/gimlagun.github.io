// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { exerciseCatalogById } from '@/data/exercises'
import type { Block } from '../blockModel'
import {
  catalogExerciseRef,
  customExerciseRef,
  type Routine as StoredRoutine,
  type WorkoutSession as StoredSession,
} from '../routines'
import { isRoutine as isStoredRoutine, isWorkoutSession as isStoredSession } from '../validators'
import { finishedOn, libraryAsSaved } from './fixtures'
import {
  createAmrapBlock,
  createCircuitBlock,
  createEmomBlock,
  createExercise,
  createForTimeBlock,
  createIntervalBlock,
  createLadderBlock,
  createSetsBlock,
} from './oldFactories'
import {
  isOldRoutine,
  isOldSession,
  type Routine,
  type RoutineBlock,
  type WorkoutSession,
} from './oldModel'
import { upgradeList, upgradeRoutine, upgradeSession } from './upgradeRecords'

const catalogId = [...exerciseCatalogById.keys()][0] ?? ''

const squat = (id: string, perSide = false) =>
  createExercise({
    id,
    ref: customExerciseRef(`Name ${id}`),
    perSide,
    target: { metric: 'reps', value: 8, weightKg: 40 },
  })

const oneOfEach = (): RoutineBlock[] => [
  createSetsBlock({
    id: 'sets',
    exercise: squat('e-sets', true),
    warmup: [{ value: 5, weightKg: 20 }],
  }),
  createSetsBlock({
    id: 'sets-held',
    exercise: createExercise({
      id: 'e-held',
      ref: catalogExerciseRef(catalogId),
      perSide: true,
      target: { metric: 'time', value: 30, weightKg: null },
    }),
    setDurationSeconds: 80,
  }),
  createSetsBlock({ id: 'sets-clock', exercise: squat('e-clock'), setDurationSeconds: 45 }),
  createCircuitBlock({ id: 'circuit', exercises: [squat('c1'), squat('c2', true)] }),
  createCircuitBlock({
    id: 'circuit-called',
    exercises: [
      createExercise({ id: 'k1', target: { metric: 'time', value: 30, weightKg: null } }),
      createExercise({ id: 'k2', target: { metric: 'time', value: 30, weightKg: null } }),
    ],
    restBetweenExercisesSeconds: 10,
    roundDurationSeconds: 90,
  }),
  createCircuitBlock({
    id: 'circuit-own-pace',
    exercises: [squat('p1'), squat('p2')],
    roundDurationSeconds: 120,
    restBetweenRoundsSeconds: 20,
  }),
  createIntervalBlock({ id: 'interval-time', name: 'Skipping', rounds: 4 }),
  createIntervalBlock({
    id: 'interval-distance',
    name: 'Run',
    catalogId,
    rounds: 3,
    work: { metric: 'distance', value: 400 },
  }),
  createAmrapBlock({ id: 'amrap', exercises: [squat('a1'), squat('a2', true)] }),
  createEmomBlock({ id: 'emom', exercises: [squat('m1')], rounds: 4 }),
  createLadderBlock({ id: 'ladder', exercises: [squat('l1'), squat('l2', true)] }),
  createForTimeBlock({ id: 'for-time', exercises: [squat('f1')], rounds: 3, timeCapSeconds: 600 }),
]

const saved = (blocks: RoutineBlock[]): Routine => ({
  id: 'routine',
  name: 'Mixed',
  description: 'All kinds',
  blocks,
  libraryRoutineId: null,
  readySeconds: 5,
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-02-01T00:00:00.000Z',
})

const parsed = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

/** Sets, weighted volume, meters and seconds of what was done. */
function totals(session: Pick<WorkoutSession, 'items'> | Pick<StoredSession, 'items'>) {
  const result = { sets: 0, volume: 0, distance: 0, time: 0 }
  for (const item of session.items) {
    result.sets += 1
    const value = item.actual.value ?? 0
    if (item.target.metric === 'reps') {
      result.volume += value * (item.actual.weightKg ?? 0)
    } else if (item.target.metric === 'distance') {
      result.distance += value
    } else if (item.target.metric === 'time') {
      result.time += value
    }
  }

  return result
}

const exerciseIds = (block: Block) => block.exercises.map((exercise) => exercise.id)

describe('upgradeRoutine', () => {
  it('converts each old kind and keeps the rest of the record in place', () => {
    const old = parsed(saved(oneOfEach()))
    expect(isOldRoutine(old)).toBe(true)
    const routine = upgradeRoutine(old) as StoredRoutine

    expect(isStoredRoutine(routine)).toBe(true)
    expect(Object.keys(routine)).toEqual(Object.keys(old))
    expect(routine).toMatchObject({
      id: 'routine',
      name: 'Mixed',
      description: 'All kinds',
      readySeconds: 5,
      updatedAt: old.updatedAt,
      createdAt: old.createdAt,
    })
    expect(routine.blocks.map((block) => block.id)).toEqual(old.blocks.map((block) => block.id))
    expect(routine.blocks.map((block) => block.format.kind)).toEqual([
      'untilDone',
      'timed',
      'every',
      'untilDone',
      'timed',
      'every',
      'timed',
      'untilDone',
      'amrap',
      'every',
      'forTime',
      'forTime',
    ])
    expect(exerciseIds(routine.blocks[0] as Block)).toEqual(['e-sets'])
    expect(exerciseIds(routine.blocks[3] as Block)).toEqual(['c1', 'c2'])
    expect(exerciseIds(routine.blocks[6] as Block)).toEqual(['interval-time-exercise'])
  })

  it('returns the same object for a record in the new model, also with no blocks', () => {
    const routine = upgradeRoutine(parsed(saved(oneOfEach()))) as StoredRoutine
    expect(upgradeRoutine(routine)).toBe(routine)

    const empty = parsed(saved([]))
    expect(upgradeRoutine(empty)).toBe(empty)
  })

  it('converts the old blocks of a record that mixes both', () => {
    const converted = upgradeRoutine(
      parsed(saved([createSetsBlock({ id: 'old' })])),
    ) as StoredRoutine
    const mixed = { ...saved([]), blocks: [createAmrapBlock({ id: 'older' }), ...converted.blocks] }
    const routine = upgradeRoutine(parsed(mixed)) as StoredRoutine

    expect(isStoredRoutine(routine)).toBe(true)
    expect(routine.blocks.map((block) => block.id)).toEqual(['older', 'old'])
    expect(routine.blocks[1]).toEqual(converted.blocks[0])
  })

  it('is null for anything else', () => {
    expect(upgradeRoutine(null)).toBeNull()
    expect(upgradeRoutine('text')).toBeNull()
    expect(upgradeRoutine({ ...saved([]), name: 3 })).toBeNull()
    expect(upgradeRoutine({ ...saved([]), blocks: [{ id: 'x', kind: 'unknown' }] })).toBeNull()
    expect(upgradeRoutine({ ...saved([]), updatedAt: 'never' })).toBeNull()
  })

  it('accepts old records with optional fields missing, adding none', () => {
    const bare: Record<string, unknown> = { ...saved([createSetsBlock({ id: 'b' })]) }
    delete bare.readySeconds
    const older: Record<string, unknown> = { ...bare }
    delete older.libraryRoutineId
    const routine = upgradeRoutine(parsed(older)) as StoredRoutine

    expect(isStoredRoutine(routine)).toBe(true)
    expect(Object.keys(routine)).toEqual(Object.keys(older))
    expect('readySeconds' in routine).toBe(false)
    expect('libraryRoutineId' in routine).toBe(false)

    const planOnly = upgradeRoutine(parsed({ ...bare, planOnly: true })) as StoredRoutine
    expect(planOnly.planOnly).toBe(true)
  })

  it('clamps values the new model refuses instead of dropping the routine', () => {
    const odd = saved([createSetsBlock({ id: 'zero', sets: 0, restSeconds: -5 })])
    const routine = upgradeRoutine(parsed(odd)) as StoredRoutine
    expect(isStoredRoutine(routine)).toBe(true)
  })
})

describe('the library as saved routines', () => {
  const library = libraryAsSaved()

  it('converts every one into a valid routine', () => {
    expect(library.length).toBeGreaterThan(50)
    for (const routine of library) {
      const old = parsed(routine)
      expect(isOldRoutine(old), routine.id).toBe(true)
      const upgraded = upgradeRoutine(old)
      expect(isStoredRoutine(upgraded), routine.id).toBe(true)
      expect(upgraded?.blocks.length).toBe(routine.blocks.length)
    }
  })

  it('gives the same object the second time', () => {
    for (const routine of library) {
      const once = upgradeRoutine(parsed(routine)) as StoredRoutine
      expect(upgradeRoutine(once)).toBe(once)
    }
  })

  it('gives the same JSON from two separate runs over copies', () => {
    const first = library.map((routine) => JSON.stringify(upgradeRoutine(parsed(routine))))
    const second = library.map((routine) => JSON.stringify(upgradeRoutine(parsed(routine))))
    expect(second).toEqual(first)
  })
})

describe('upgradeSession', () => {
  it('converts each old kind and keeps every item matching its block and exercise', () => {
    const old = parsed(finishedOn(saved(oneOfEach())))
    expect(isOldSession(old)).toBe(true)
    const session = upgradeSession(old) as StoredSession

    expect(isStoredSession(session)).toBe(true)
    expect(Object.keys(session)).toEqual(Object.keys(old))
    expect(session.items).toHaveLength(old.items.length)

    for (const item of session.items) {
      const block = session.prescription.find((candidate) => candidate.id === item.blockId)
      expect(block, item.blockId).toBeDefined()
      const exercise = block?.exercises.find((candidate) => {
        const ref = candidate.ref
        return ref.source === 'custom'
          ? ref.name === item.exerciseName
          : ref.catalogId === item.catalogId
      })
      expect(exercise, `${item.blockId} ${item.exerciseName}`).toBeDefined()
    }
  })

  it('gives an interval item the catalog id of its block', () => {
    const old = parsed(finishedOn(saved(oneOfEach())))
    const session = upgradeSession(old) as StoredSession
    const distance = session.items.filter((item) => item.blockId === 'interval-distance')
    const time = session.items.filter((item) => item.blockId === 'interval-time')

    expect(distance.length).toBeGreaterThan(0)
    expect(distance.every((item) => item.catalogId === catalogId)).toBe(true)
    expect(time.every((item) => item.catalogId === null)).toBe(true)
  })

  it('converts the target of each item and nothing else about it', () => {
    const old = parsed(finishedOn(saved(oneOfEach())))
    const session = upgradeSession(old) as StoredSession

    session.items.forEach((item, index) => {
      const before = old.items[index]
      expect(item.target).toEqual({ ...before?.target, rpe: null })
      expect(item.actual).toEqual(before?.actual)
      expect(item.side).toBe(before?.side)
      expect(item.roundIndex).toBe(before?.roundIndex)
      expect(item.setIndex).toBe(before?.setIndex)
      expect(item.completedAt).toBe(before?.completedAt)
      expect(item.confirmed).toBe(before?.confirmed)
    })
  })

  it('turns block times into a list of one', () => {
    const old = parsed(finishedOn(saved(oneOfEach())))
    expect(old.blockTimes).toEqual({ ladder: 123, 'for-time': 123 })
    const session = upgradeSession(old) as StoredSession
    expect(session.blockTimes).toEqual({ ladder: [123], 'for-time': [123] })
  })

  it('keeps the totals of every library routine', () => {
    for (const routine of libraryAsSaved()) {
      const old = parsed(finishedOn(routine))
      const session = upgradeSession(old) as StoredSession
      expect(isStoredSession(session), routine.id).toBe(true)
      expect(session.items.length, routine.id).toBeGreaterThan(0)
      expect(totals(session), routine.id).toEqual(totals(old))
      expect(session.items.map((item) => item.actual)).toEqual(old.items.map((item) => item.actual))
      expect(session.durationSeconds).toBe(old.durationSeconds)
      expect(session.id).toBe(old.id)
    }
  })

  it('gives the same JSON from two separate runs over copies, and the same object twice', () => {
    const sessions = libraryAsSaved().map((routine) => finishedOn(routine))
    const first = sessions.map((session) => JSON.stringify(upgradeSession(parsed(session))))
    const second = sessions.map((session) => JSON.stringify(upgradeSession(parsed(session))))
    expect(second).toEqual(first)

    for (const session of sessions) {
      const once = upgradeSession(parsed(session)) as StoredSession
      expect(upgradeSession(once)).toBe(once)
    }
  })

  it('accepts old sessions with optional fields missing, adding none', () => {
    const full = finishedOn(saved([createSetsBlock({ id: 'b' })]))
    const noTimes: Record<string, unknown> = { ...full }
    delete noTimes.blockTimes
    const items = full.items.map((item) => {
      const bare: Record<string, unknown> = { ...item }
      delete bare.confirmed
      return bare
    })
    const old = parsed({
      ...noTimes,
      items,
      plan: { planId: 'p', planName: 'P', weekIndex: 1, weekday: 2 },
    })
    const session = upgradeSession(old) as StoredSession

    expect(isStoredSession(session)).toBe(true)
    expect('blockTimes' in session).toBe(false)
    expect(session.items.every((item) => !('confirmed' in item))).toBe(true)
    expect(session.plan).toEqual({ planId: 'p', planName: 'P', weekIndex: 1, weekday: 2 })
  })

  it('keeps a session with no blocks and no items as it is', () => {
    const empty = parsed({ ...finishedOn(saved([createSetsBlock()])), prescription: [], items: [] })
    expect(upgradeSession(empty)).toBe(empty)
  })

  it('is null for anything else', () => {
    expect(upgradeSession(undefined)).toBeNull()
    expect(upgradeSession({ id: 'x' })).toBeNull()
    const old = parsed(finishedOn(saved([createSetsBlock()])))
    expect(upgradeSession({ ...old, items: [{ ...old.items[0], target: 4 }] })).toBeNull()
    expect(upgradeSession({ ...old, blockTimes: { a: 'long' } })).toBeNull()
  })
})

describe('upgradeList', () => {
  it('keeps unreadable values, in place and as they were', () => {
    const good = parsed(saved([createSetsBlock({ id: 'b' })]))
    const broken = { id: 'broken', blocks: 'nope' }
    const result = upgradeList([broken, good, 7], upgradeRoutine)

    expect(result.unreadable).toEqual([broken, 7])
    expect(result.unreadable[0]).toBe(broken)
    expect(result.items).toHaveLength(1)
    expect(result.changed).toBe(true)
    expect(result.merged[0]).toBe(broken)
    expect(result.merged[2]).toBe(7)
    expect(isStoredRoutine(result.merged[1])).toBe(true)
  })

  it('is not changed when everything is new or unreadable', () => {
    const routine = upgradeRoutine(parsed(saved([createSetsBlock({ id: 'b' })]))) as StoredRoutine
    const result = upgradeList([routine, 'x'], upgradeRoutine)
    expect(result.changed).toBe(false)
    expect(result.items[0]).toBe(routine)
  })

  it('treats a throwing upgrade as unreadable', () => {
    const result = upgradeList([1], () => {
      throw new Error('bad')
    })
    expect(result.unreadable).toEqual([1])
  })
})
