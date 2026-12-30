// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import type { Block, Exercise, Format, Sides, Target } from './blockModel'
import { catalogExerciseRef } from './routines'
import { canSwap, changeSets, setsChange, swapInWorkout, undoSwap } from './runChanges'
import {
  addRound,
  advance,
  createRun,
  finishWork,
  setLoad,
  skip,
  start,
  toggleEntry,
} from './runClock'
import type { Run } from './runState'
import { currentSegment, sessionBlocks, timelineOf } from './runTimeline'
import { isActiveWorkout } from './validators'
import { buildSession, changedLoads } from './workout'

const at = (seconds: number) => 1_000_000 + seconds * 1000

const ex = (id: string, more: { sides?: Sides; targets?: Target[]; weightKg?: number } = {}) =>
  createExercise({
    id,
    ref: catalogExerciseRef(id),
    sides: more.sides ?? 'together',
    targets: more.targets ?? [createTarget({ weightKg: more.weightKg ?? null })],
  })
const blk = (id: string, format: Format, exercises: Exercise[], extra: Partial<Block> = {}) =>
  createBlock(format, { id, exercises, ...extra })
const sets = (rounds: number, rest = 60): Format => ({
  kind: 'untilDone',
  rounds,
  restBetweenExercises: 0,
  restBetweenRounds: rest,
})
const every = (rounds: number, seconds = 120): Format => ({
  kind: 'every',
  rounds,
  seconds,
  per: 'round',
  restBetweenRounds: 0,
})
const timed = (rounds: number): Format => ({
  kind: 'timed',
  rounds,
  workSeconds: 30,
  restSeconds: 10,
  restBetweenRounds: null,
})
const make = (blocks: Block[]) =>
  createRun(
    {
      id: 'r',
      name: 'R',
      description: '',
      libraryRoutineId: null,
      blocks,
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    { readySeconds: 10 },
  )
const begun = (blocks: Block[]) => start(make(blocks), at(0))

const where = (run: Run) => {
  const segment = currentSegment(run)
  return segment ? `${segment.blockId} ${segment.role} ${segment.round}` : null
}
const done = (run: Run, id: string) => (run.entries[id] ?? []).map((entry) => entry.done)

/** What a reload checks: the stored value is a workout, and its position exists. */
function expectStorable(run: Run) {
  const stored: unknown = JSON.parse(JSON.stringify(run))
  expect(isActiveWorkout(stored)).toBe(true)
  if (run.position) {
    expect(timelineOf(run).some(({ id }) => id === run.position?.segmentId)).toBe(true)
  }
}

describe('changing the sets', () => {
  it('waits for Start, and leaves out AMRAPs and for-time blocks', () => {
    expect(setsChange(make([blk('a', sets(3), [ex('bench-press')])]), 'a')).toBeNull()
    const list = begun([
      blk('a', { kind: 'forTime', rounds: 2, capSeconds: null }, [ex('push-up')]),
      blk('b', { kind: 'amrap', seconds: 300 }, [ex('air-squat')]),
    ])
    expect(setsChange(list, 'a')).toBeNull()
    expect(setsChange(list, 'b')).toBeNull()
  })

  it('adds a set like the last one, with the weight picked for it', () => {
    let run = begun([blk('a', sets(2), [ex('bench-press', { weightKg: 50 })])])
    run = setLoad(run, 'bench-press', 0, 60)
    const more = changeSets(run, at(5), 'a', 1)
    expect(sessionBlocks(more)[0]?.format).toMatchObject({ rounds: 3 })
    expect(more.entries['bench-press']?.map(({ weightKg }) => weightKg)).toEqual([60, 60, 60])
    expect(more.position).toEqual(run.position)
    expect(run.routine.blocks[0]?.format).toMatchObject({ rounds: 2 })
    expectStorable(more)

    const back = changeSets(more, at(6), 'a', -1)
    expect(back.entries).toEqual(run.entries)
    expect(sessionBlocks(back)).toEqual(sessionBlocks(run))
  })

  it('comes again when the workout was over', () => {
    let run = begun([blk('a', sets(1), [ex('bench-press')])])
    run = finishWork(run, at(20))
    expect(run.position).toBeNull()
    const more = changeSets(run, at(30), 'a', 1)
    expect(where(more)).toBe('a work 1')
    expect(done(more, 'bench-press')).toEqual([true, false])
    expectStorable(more)
    expect(changeSets(more, at(31), 'a', -1)).toMatchObject({ entries: run.entries })
    expect(finishWork(more, at(60)).position).toBeNull()
  })

  it('keeps the rest before the next block, and the new set comes after it', () => {
    let run = begun([blk('a', sets(1), [ex('bench-press')]), blk('b', sets(1), [ex('air-squat')])])
    run = finishWork(run, at(20))
    expect(where(run)).toBe('a rest 0')
    const more = changeSets(run, at(30), 'a', 1)
    expect(more.position).toEqual(run.position)
    expect(where(advance(more, at(80), true).run)).toBe('a work 1')
  })

  it('does not break into a block that has begun', () => {
    const blocks = [blk('a', sets(1), [ex('bench-press')]), blk('b', sets(2), [ex('air-squat')])]
    let run = skip(finishWork(begun(blocks), at(20)), at(21))
    expect(where(run)).toBe('b work 0')
    run = finishWork(run, at(40))
    const more = changeSets(run, at(45), 'a', 1)
    expect(more.blockOrder).toEqual(['b', 'a'])
    expect(more.position).toEqual(run.position)
    expectStorable(more)
    const last = finishWork(skip(more, at(50)), at(60))
    expect(where(skip(last, at(61)))).toBe('a work 1')
  })

  it('comes before a block that only waits', () => {
    const blocks = [blk('a', sets(1, 0), [ex('bench-press')]), blk('b', timed(2), [ex('burpee')])]
    const run = finishWork(begun(blocks), at(20))
    expect(where(run)).toBe('b setup 0')
    expect(where(changeSets(run, at(30), 'a', 1))).toBe('a work 1')
  })

  it('counts sides, rounds of a circuit and whole repeats', () => {
    const run = begun([
      blk('a', every(2), [ex('single-arm-dumbbell-row', { sides: 'inTurn' }), ex('push-up')]),
      blk('b', timed(4), [ex('burpee')], { repeat: { times: 2, restSeconds: 60 } }),
    ])
    expect(setsChange(run, 'a')).toMatchObject({ unit: 'round', sets: 2 })
    expect(setsChange(run, 'b')).toMatchObject({ unit: 'repeat', sets: 2, canRemove: false })
    const more = changeSets(changeSets(run, at(1), 'a', 1), at(1), 'b', 1)
    expect(more.entries['single-arm-dumbbell-row']?.map(({ side }) => side)).toEqual([
      'left',
      'right',
      'left',
      'right',
      'left',
      'right',
    ])
    expect(more.entries['burpee']).toHaveLength(12)
    expectStorable(more)
  })

  it('gives a new round the last target, and keeps the weight of each round', () => {
    const targets = [
      createTarget({ value: 10, weightKg: 40 }),
      createTarget({ value: 6, weightKg: 60 }),
    ]
    const run = setLoad(
      begun([blk('a', sets(2), [ex('bench-press', { targets })])]),
      'bench-press',
      1,
      65,
    )
    const more = changeSets(run, at(1), 'a', 1)
    expect(more.entries['bench-press']?.map(({ value, weightKg }) => [value, weightKg])).toEqual([
      [10, 40],
      [6, 65],
      [6, 65],
    ])
    expectStorable(more)
  })

  it('does not take away a set that is done or under way', () => {
    const run = advance(begun([blk('a', every(2), [ex('push-up')])]), at(200), true).run
    expect(where(run)).toBe('a work 1')
    expect(setsChange(run, 'a')?.canRemove).toBe(false)
    expect(changeSets(run, at(200), 'a', -1)).toBe(run)
  })

  it('ends the workout when the last set left is taken away in its rest', () => {
    const run = finishWork(begun([blk('a', sets(2), [ex('push-up')])]), at(20))
    expect(where(run)).toBe('a rest 0')
    expect(changeSets(run, at(25), 'a', -1).position).toBeNull()
  })
})

describe('swapping an exercise', () => {
  const idOf = (run: Run, catalogId: string) =>
    sessionBlocks(run)
      .flatMap(({ exercises }) => exercises)
      .filter(({ ref }) => ref.source === 'catalog' && ref.catalogId === catalogId)
      .map(({ id }) => id)

  it('takes its place when nothing of it is done, with the weight it opens with', () => {
    const run = begun([blk('a', sets(3), [ex('bench-press', { weightKg: 60 })])])
    const next = swapInWorkout(run, at(5), 'bench-press', 'dumbbell-bench-press', (blocks) => ({
      [blocks[0]?.exercises[0]?.id ?? '']: [20],
    }))
    const [id = ''] = idOf(next, 'dumbbell-bench-press')
    expect(next.routine.blocks.map((block) => block.id)).toEqual(['a'])
    expect(next.entries[id]?.map(({ weightKg }) => weightKg)).toEqual([20, 20, 20])
    expect(next.entries['bench-press']).toBeUndefined()
    expect(where(next)).toBe('a work 0')
    expect(run.routine.blocks[0]?.exercises[0]?.id).toBe('bench-press')
    expectStorable(next)
  })

  it('leaves the sets done with the old exercise, also in history', () => {
    let run = begun([blk('a', sets(3), [ex('bench-press', { weightKg: 60 })])])
    run = finishWork(run, at(30))
    const next = swapInWorkout(run, at(40), 'bench-press', 'push-up')
    expect(next.routine.blocks.map(({ format }) => format)).toMatchObject([
      { rounds: 1 },
      { rounds: 2 },
    ])
    // The rest goes on, and leads to the new exercise.
    expect(next.position).toEqual(run.position)
    expectStorable(next)
    const after = finishWork(advance(next, at(100), true).run, at(120))
    const session = buildSession({ run: after, now: at(130), language: 'en' })
    expect(session.items.map(({ catalogId }) => catalogId)).toEqual(['bench-press', 'push-up'])
    expect(session.prescription).toHaveLength(2)
    expect(changedLoads(after)).toEqual({})
  })

  it('stops the clock of the old exercise, and the new one waits for Start', () => {
    const run = advance(begun([blk('a', every(3), [ex('bench-press')])]), at(20), true).run
    expect(where(run)).toBe('a work 0')
    const next = swapInWorkout(run, at(20), 'bench-press', 'push-up')
    expect(where(next)).toBe('a setup 0')
    expect(next.position?.startedAt).toBeNull()
    expectStorable(next)
  })

  it('lets the window of a set that is done run out', () => {
    let run = advance(begun([blk('a', every(3), [ex('bench-press')])]), at(20), true).run
    run = finishWork(run, at(50))
    const next = swapInWorkout(run, at(60), 'bench-press', 'push-up')
    expect(next.position).toEqual(run.position)
    const later = advance(next, at(400), false).run
    expect(currentSegment(later)?.logs.length === 0 || later.position?.startedAt === null).toBe(
      true,
    )
    expect(currentSegment(later)?.blockId).not.toBe('a')
  })

  it('keeps what is done of the others in the round of a circuit', () => {
    let run = begun([blk('a', sets(3), [ex('bench-press'), ex('air-squat')])])
    run = finishWork(run, at(20))
    run = finishWork(run, at(40))
    run = finishWork(skip(run, at(41)), at(60))
    expect(done(run, 'bench-press')).toEqual([true, true, false])
    const next = swapInWorkout(run, at(61), 'air-squat', 'reverse-lunge')
    expect(done(next, 'bench-press')).toEqual([true])
    const [, second = ''] = idOf(next, 'bench-press')
    expect(done(next, second)).toEqual([true, false])
    const [lunge = ''] = idOf(next, 'reverse-lunge')
    expect(currentSegment(next)?.exerciseIds).toEqual([lunge])
    expectStorable(next)
  })

  it('splits repeats without losing a set', () => {
    let run = begun([blk('a', timed(3), [ex('burpee')], { repeat: { times: 3, restSeconds: 60 } })])
    for (let index = 0; index < 4; index += 1) {
      run = toggleEntry(run, at(1), 'burpee', index)
    }
    const next = swapInWorkout(run, at(2), 'burpee', 'mountain-climber')
    expect(
      next.routine.blocks.map(({ repeat, format }) => [
        repeat.times,
        'rounds' in format ? format.rounds : 0,
      ]),
    ).toEqual([
      [1, 3],
      [1, 1],
      [1, 2],
      [1, 3],
    ])
    expect(Object.values(next.entries).flat()).toHaveLength(9)
    expect(
      Object.values(next.entries)
        .flat()
        .filter((entry) => entry.done),
    ).toHaveLength(4)
    expectStorable(next)
  })

  it('is offered while something of it is left, and in a list only before it begins', () => {
    const run = begun([
      blk('a', sets(1), [ex('bench-press')]),
      blk('b', { kind: 'amrap', seconds: 300 }, [ex('air-squat')]),
    ])
    expect(canSwap(make([blk('a', sets(1), [ex('bench-press')])]), 'bench-press')).toBe(false)
    expect(canSwap(run, 'bench-press')).toBe(true)
    expect(canSwap(finishWork(run, at(5)), 'bench-press')).toBe(false)
    expect(canSwap(run, 'air-squat')).toBe(true)
    const swapped = swapInWorkout(run, at(5), 'air-squat', 'reverse-lunge')
    expect(idOf(swapped, 'reverse-lunge')).toHaveLength(1)
    expect(swapped.position).toEqual(run.position)
    expectStorable(swapped)
    const segment = timelineOf(run).find(({ blockId, role }) => blockId === 'b' && role === 'work')
    expect(canSwap(addRound(run, at(6), segment?.id ?? ''), 'air-squat')).toBe(false)
  })

  it('goes back, with the sets done since in other blocks', () => {
    let run = begun([
      blk('a', sets(2), [ex('bench-press', { weightKg: 60 })]),
      blk('b', sets(1), [ex('air-squat')]),
    ])
    run = finishWork(run, at(20))
    const swapped = swapInWorkout(run, at(30), 'bench-press', 'push-up')
    const since = toggleEntry(swapped, at(35), 'air-squat', 0)
    const back = undoSwap(since, at(36), run)
    expect(back.routine).toEqual(run.routine)
    expect(done(back, 'bench-press')).toEqual([true, false])
    expect(done(back, 'air-squat')).toEqual([true])
    expect(back.position).toEqual(run.position)
    expectStorable(back)
  })
})
