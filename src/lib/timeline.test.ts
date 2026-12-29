// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import type { Block, Exercise, Format, Sides, Target } from './blockModel'
import { createBlock, createExercise, createTarget, entryCount } from './blockHelpers'
import { catalogExerciseRef, customExerciseRef } from './routines'
import type { Segment } from './segment'
import { compileTimeline } from './timeline'

const ex = (
  id: string,
  options: {
    sides?: Sides
    targets?: Target[]
    metric?: Target['metric']
    value?: Target['value']
  } = {},
): Exercise =>
  createExercise({
    id,
    ref: customExerciseRef(id),
    sides: options.sides ?? 'together',
    targets: options.targets ?? [
      createTarget({
        metric: options.metric ?? 'reps',
        value: options.value === undefined ? 10 : options.value,
      }),
    ],
  })

const block = (id: string, format: Format, exercises: Exercise[], extra: Partial<Block> = {}) =>
  createBlock(format, { id, exercises, ...extra })

function line(segment: Segment): string {
  const ends =
    segment.role === 'setup'
      ? ''
      : segment.ends.by === 'clock'
        ? String(segment.ends.seconds)
        : segment.ends.capSeconds === null
          ? 'done'
          : `cap${segment.ends.capSeconds}`
  const flags = [
    segment.side,
    segment.restInside && 'inside',
    segment.stopwatch && 'watch',
    segment.betweenBlocks && 'between',
  ].filter(Boolean)
  return [segment.role, ends, segment.exerciseIds.join('+'), ...flags].filter(Boolean).join(' ')
}

const show = (blocks: Block[], ready = 10) => compileTimeline(blocks, ready).map(line)

describe('compileTimeline', () => {
  it('compiles a Tabata of two exercises', () => {
    const tabata = block(
      'b',
      { kind: 'timed', rounds: 4, workSeconds: 20, restSeconds: 10, restBetweenRounds: null },
      [ex('squat', { metric: 'time', value: null }), ex('burpee', { metric: 'time', value: null })],
    )
    expect(show([tabata])).toEqual([
      'setup squat',
      'ready 10 squat',
      ...Array.from({ length: 4 }, (_, round) => [
        'work 20 squat',
        'rest 10',
        'work 20 burpee',
        ...(round < 3 ? ['rest 10'] : []),
      ]).flat(),
    ])
  })

  it('compiles 3 x 10 with rest', () => {
    const sets = block(
      'b',
      { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 },
      [ex('squat')],
    )
    expect(show([sets])).toEqual([
      'work done squat',
      'rest 90',
      'work done squat',
      'rest 90',
      'work done squat',
    ])
  })

  it('compiles 3 x 10 every 120 s', () => {
    const every = block(
      'b',
      { kind: 'every', rounds: 3, seconds: 120, per: 'round', restBetweenRounds: 0 },
      [ex('squat')],
    )
    expect(show([every])).toEqual([
      'setup squat',
      'ready 10 squat',
      'work 120 squat inside',
      'work 120 squat inside',
      'work 120 squat inside',
    ])
  })

  it('compiles a superset of reps and a hold with no rest between', () => {
    const superset = block(
      'b',
      { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 60 },
      [ex('row'), ex('plank', { metric: 'time', value: 30 })],
    )
    expect(show([superset])).toEqual([
      'work done row',
      'ready 10 plank',
      'work 30 plank',
      'rest 60',
      'work done row',
      'ready 10 plank',
      'work 30 plank',
    ])
  })

  it('rests after the last set too when the user ends the sets and a block follows', () => {
    const sets = (id: string) =>
      block(id, { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 90 }, [
        ex(id),
      ])
    expect(show([sets('row'), sets('dip')])).toEqual([
      'work done row',
      'rest 90',
      'work done row',
      'rest 90',
      'work done dip',
      'rest 90',
      'work done dip',
    ])
  })

  it('goes on by itself between intervals of one exercise, or of ones the user named', () => {
    const interval = (id: string, exercise: Exercise) =>
      block(
        id,
        { kind: 'timed', rounds: 1, workSeconds: 60, restSeconds: 0, restBetweenRounds: null },
        [exercise],
      )
    const open = { metric: 'time', value: null } as const
    const known = (id: string, catalogId: string) => ({
      ...ex(id, open),
      ref: catalogExerciseRef(catalogId),
    })
    const between = (from: Exercise, to: Exercise) =>
      show([interval('a', from), interval('b', to)])[3]

    expect(between(ex('easy', open), ex('hard', open))).toBe('ready 60 hard between')
    expect(between(known('easy', 'rowing'), known('hard', 'rowing'))).toBe('ready 60 hard between')
    expect(between(known('run', 'running'), ex('hard', open))).toBe('setup hard')
  })

  it('puts a ready before a hold that follows work the user ended', () => {
    const hold = block(
      'b',
      { kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 0 },
      [
        ex('row'),
        ex('plank', { metric: 'time', value: null }),
        ex('hang', { metric: 'time', value: 20 }),
      ],
    )
    expect(show([hold])).toEqual([
      'work done row',
      'ready 10 plank',
      'work done plank watch',
      'ready 10 hang',
      'work 20 hang',
    ])
    expect(show([hold], 0)).toEqual(['work done row', 'work done plank watch', 'work 20 hang'])
  })

  it('changes sides of a side plank on the clock', () => {
    const plank = ex('side', { sides: 'inTurn', metric: 'time', value: null })
    const timed = block(
      'b',
      { kind: 'timed', rounds: 2, workSeconds: 30, restSeconds: 15, restBetweenRounds: null },
      [plank],
    )
    expect(show([timed])).toEqual([
      'setup side left',
      'ready 10 side left',
      'work 30 side left',
      'ready 5 side right',
      'work 30 side right',
      'rest 15',
      'work 30 side left',
      'ready 5 side right',
      'work 30 side right',
    ])

    const untilDone = block(
      'b',
      { kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 0 },
      [ex('side', { sides: 'inTurn', metric: 'time', value: 40 })],
    )
    expect(show([untilDone])).toEqual([
      'setup side left',
      'ready 10 side left',
      'work 40 side left',
      'ready 5 side right',
      'work 40 side right',
    ])
  })

  it('has no change of side for reps in untilDone', () => {
    const sets = block(
      'b',
      { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 45 },
      [ex('row', { sides: 'inTurn' })],
    )
    expect(show([sets])).toEqual([
      'work done row left',
      'work done row right',
      'rest 45',
      'work done row left',
      'work done row right',
    ])
    const entries = compileTimeline([sets], 10).flatMap((segment) =>
      segment.logs.map((l) => l.index),
    )
    expect(entries).toEqual([0, 1, 2, 3])
  })

  it('compiles an alternating EMOM with round rest', () => {
    const emom = block(
      'b',
      { kind: 'every', rounds: 2, seconds: 60, per: 'exercise', restBetweenRounds: 30 },
      [ex('a'), ex('b')],
    )
    expect(show([emom])).toEqual([
      'setup a',
      'ready 10 a',
      'work 60 a inside',
      'work 60 b inside',
      'rest 30',
      'work 60 a inside',
      'work 60 b inside',
    ])
  })

  it('holds both sides in one every window', () => {
    const every = block(
      'b',
      { kind: 'every', rounds: 1, seconds: 90, per: 'round', restBetweenRounds: 0 },
      [ex('row', { sides: 'inTurn' })],
    )
    const [, , work] = compileTimeline([every], 10)
    expect(work?.side).toBeNull()
    expect(work?.logs).toEqual([
      { exerciseId: 'row', index: 0 },
      { exerciseId: 'row', index: 1 },
    ])
  })

  it('compiles 3 AMRAPs with rest', () => {
    const amrap = block('b', { kind: 'amrap', seconds: 300 }, [ex('a'), ex('b')], {
      repeat: { times: 3, restSeconds: 60 },
    })
    const timeline = compileTimeline([amrap], 10)
    expect(timeline.map(line)).toEqual([
      'setup a+b',
      'ready 10 a+b',
      'work 300 a+b',
      'rest 60',
      'work 300 a+b',
      'rest 60',
      'work 300 a+b',
    ])
    expect(timeline.every((segment) => segment.logs.length === 0)).toBe(true)
  })

  it('compiles 21-15-9 for time', () => {
    const targets = [21, 15, 9].map((value) => createTarget({ value }))
    const ladder = block('b', { kind: 'forTime', rounds: 3, capSeconds: 600 }, [
      ex('thruster', { targets }),
      ex('pullup', { targets }),
    ])
    const timeline = compileTimeline([ladder], 10)
    expect(timeline.map(line)).toEqual([
      'setup thruster+pullup',
      'ready 10 thruster+pullup',
      'work cap600 thruster+pullup watch',
    ])
    expect(timeline[2]?.logs).toEqual([
      { exerciseId: 'thruster', index: 0 },
      { exerciseId: 'pullup', index: 0 },
      { exerciseId: 'thruster', index: 1 },
      { exerciseId: 'pullup', index: 1 },
      { exerciseId: 'thruster', index: 2 },
      { exerciseId: 'pullup', index: 2 },
    ])
  })

  it('compiles a drop set: 3 rounds without rest, repeated with rest', () => {
    const drop = block(
      'b',
      { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 0 },
      [ex('curl')],
      { repeat: { times: 3, restSeconds: 90 } },
    )
    const work = 'work done curl'
    expect(show([drop])).toEqual([
      work,
      work,
      work,
      'rest 90',
      work,
      work,
      work,
      'rest 90',
      work,
      work,
      work,
    ])
  })

  it('follows a block on its own, or waits for Start', () => {
    const catalogExercise = (id: string, catalogId: string) =>
      createExercise({
        id,
        ref: catalogExerciseRef(catalogId),
        targets: [createTarget({ metric: 'time', value: null })],
      })
    const format: Format = {
      kind: 'timed',
      rounds: 1,
      workSeconds: 20,
      restSeconds: 0,
      restBetweenRounds: null,
    }
    const first = block('a', format, [catalogExercise('x', 'burpee')])
    const second = block('b', format, [catalogExercise('y', 'burpee')])
    expect(show([first, second])).toEqual([
      'setup x',
      'ready 10 x',
      'work 20 x',
      'ready 60 y between',
      'work 20 y',
    ])
    expect(show([first, second], 0)).toEqual([
      'setup x',
      'work 20 x',
      'ready 60 y between',
      'work 20 y',
    ])

    const free = block('c', format, [ex('z', { metric: 'time', value: null })])
    expect(show([first, free])).toEqual([
      'setup x',
      'ready 10 x',
      'work 20 x',
      'setup z',
      'ready 10 z',
      'work 20 z',
    ])
  })

  it('uses the ready seconds of the block over the routine', () => {
    const format: Format = {
      kind: 'timed',
      rounds: 1,
      workSeconds: 20,
      restSeconds: 0,
      restBetweenRounds: null,
    }
    const own = block('b', format, [ex('a', { metric: 'time', value: null })], { readySeconds: 25 })
    const off = block('c', format, [ex('a', { metric: 'time', value: null })], { readySeconds: 0 })
    expect(show([own], 10)).toEqual(['setup a', 'ready 25 a', 'work 20 a'])
    expect(show([off], 10)).toEqual(['setup a', 'work 20 a'])
  })

  it('gives every segment a unique id and logs every entry once for the library', () => {
    for (const routine of defaultRoutines) {
      const blocks = createRoutineFromDefault(routine, 'en').blocks
      const timeline = compileTimeline(blocks, 10)
      const ids = timeline.map((segment) => segment.id)
      expect(new Set(ids).size, routine.id).toBe(ids.length)

      const logged = new Map<string, number>()
      for (const segment of timeline) {
        for (const log of segment.logs) {
          const key = `${log.exerciseId}:${log.index}`
          logged.set(key, (logged.get(key) ?? 0) + 1)
        }
      }

      for (const item of blocks) {
        for (const exercise of item.exercises) {
          const count = entryCount(item, exercise)
          for (let index = 0; index < count; index++) {
            expect(logged.get(`${exercise.id}:${index}`), `${routine.id} ${exercise.id}`).toBe(1)
          }
        }
      }
    }
  })
})
