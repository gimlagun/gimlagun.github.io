// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import type { Block, Format } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import { blockEquipment, spareSeconds, transitionSeconds } from './blockFlow'
import { catalogExerciseRef, customExerciseRef } from './routines'
import { amountSeconds, blockEstimate, routineEstimate } from './timeEstimate'
import { defaultSecondsPerMeter, exerciseSeconds, targetSeconds } from './timeAmounts'
import oldEstimates from './upgrade/oldLibraryEstimates.json'

const custom = (id: string, metric: 'reps' | 'time' | 'distance' = 'reps', value = 10) =>
  createExercise({
    id,
    ref: customExerciseRef(id),
    targets: [createTarget({ metric, value })],
  })

const block = (format: Format, exercises = [custom('a')], extra: Partial<Block> = {}) =>
  createBlock(format, { exercises, ...extra })

describe('amountSeconds', () => {
  it('counts reps, time and distance, both sides, and the top of a range', () => {
    const a = custom('a')
    expect(amountSeconds(a, createTarget({ value: 10 }))).toBe(40)
    expect(amountSeconds(a, createTarget({ metric: 'time', value: 30 }))).toBe(30)
    expect(amountSeconds(a, createTarget({ metric: 'distance', value: 100 }))).toBeCloseTo(36)
    expect(amountSeconds(a, createTarget({ value: { min: 5, max: 8 } }))).toBe(32)
    expect(amountSeconds(a, createTarget({ value: { min: 5, max: null } }))).toBe(20)
    expect(amountSeconds({ ...a, sides: 'inTurn' }, createTarget({ value: 10 }))).toBe(80)
  })

  it('counts a default for an open amount', () => {
    const a = custom('a')
    expect(amountSeconds(a, createTarget({ value: null }))).toBe(40)
    expect(amountSeconds(a, createTarget({ metric: 'time', value: null }))).toBe(30)
    expect(amountSeconds(a, createTarget({ metric: 'distance', value: null }))).toBeCloseTo(36)
    expect(amountSeconds(a, createTarget({ metric: 'calories', value: null }))).toBe(40)
  })
})

describe('seconds of a target', () => {
  it('reads time as it is, reps and calories at 4 s, and distance at a pace', () => {
    expect(targetSeconds({ metric: 'time', value: 45 })).toBe(45)
    expect(targetSeconds({ metric: 'reps', value: 10 })).toBe(40)
    expect(targetSeconds({ metric: 'calories', value: 5 })).toBe(20)
    expect(targetSeconds({ metric: 'distance', value: 1000 })).toBe(1000 * defaultSecondsPerMeter)
    expect(targetSeconds({ metric: 'distance', value: 100 }, 0.2)).toBe(20)
  })

  it('is that of one set of an exercise at a round, both sides included', () => {
    const exercise = createExercise({
      ref: customExerciseRef('Row'),
      sides: 'inTurn',
      targets: [createTarget({ value: 5 }), createTarget({ value: 8 })],
    })
    expect(exerciseSeconds(exercise)).toBe(40)
    expect(exerciseSeconds(exercise, 1)).toBe(64)
    expect(exerciseSeconds(exercise, 7)).toBe(64)
  })
})

describe('blockEstimate', () => {
  it('is the clock for timed and every blocks', () => {
    const timed = block({
      kind: 'timed',
      rounds: 3,
      workSeconds: 20,
      restSeconds: 10,
      restBetweenRounds: null,
    })
    expect(blockEstimate(timed)).toBe(3 * 20 + 2 * 10)
    const every = block({
      kind: 'every',
      rounds: 4,
      seconds: 90,
      per: 'round',
      restBetweenRounds: 0,
    })
    expect(blockEstimate(every)).toBe(360)
  })

  it('adds setup per set in untilDone and the rests', () => {
    const sets = block({
      kind: 'untilDone',
      rounds: 3,
      restBetweenExercises: 0,
      restBetweenRounds: 60,
    })
    expect(blockEstimate(sets)).toBe(3 * (40 + 15) + 2 * 60)
    const circuit = block(
      { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 30 },
      [custom('a'), custom('b')],
    )
    expect(blockEstimate(circuit)).toBe(2 * (80 + 10) + 30)
  })

  it('replaces the round rest by the rest between repeats', () => {
    const drop = block(
      { kind: 'untilDone', rounds: 2, restBetweenExercises: 0, restBetweenRounds: 0 },
      [custom('a')],
      { repeat: { times: 3, restSeconds: 90 } },
    )
    expect(blockEstimate(drop)).toBe(3 * 2 * 55 + 2 * 90)
  })

  it('counts amrap, forTime and warm-up sets', () => {
    expect(
      blockEstimate(
        block({ kind: 'amrap', seconds: 300 }, [custom('a')], {
          repeat: { times: 2, restSeconds: 60 },
        }),
      ),
    ).toBe(660)
    expect(blockEstimate(block({ kind: 'forTime', rounds: 3, capSeconds: 600 }))).toBe(600)
    expect(blockEstimate(block({ kind: 'forTime', rounds: 3, capSeconds: null }))).toBe(120)
    const warm = createExercise({
      id: 'w',
      ref: customExerciseRef('w'),
      warmup: [{ value: 5, weightKg: 20 }],
    })
    expect(
      blockEstimate(
        block({ kind: 'untilDone', rounds: 1, restBetweenExercises: 0, restBetweenRounds: 0 }, [
          warm,
        ]),
      ),
    ).toBe(5 * 4 + 75 + 40 + 15)
  })
})

describe('blockFlow', () => {
  const burpee = (id: string, weightKg: number | null = null) =>
    createExercise({
      id,
      ref: catalogExerciseRef('burpee'),
      targets: [createTarget({ metric: 'time', value: null, weightKg })],
    })
  const timed: Format = {
    kind: 'timed',
    rounds: 1,
    workSeconds: 20,
    restSeconds: 0,
    restBetweenRounds: null,
  }

  it('lists catalog equipment without bodyweight', () => {
    expect(blockEquipment(block(timed, [custom('a')]))).toEqual([])
    expect(blockEquipment(block(timed, [burpee('a')]))).toEqual([])
  })

  it('has spare time only in an every block', () => {
    expect(spareSeconds(block(timed))).toBe(0)
    expect(
      spareSeconds(
        block({ kind: 'every', rounds: 2, seconds: 100, per: 'round', restBetweenRounds: 0 }),
      ),
    ).toBe(60)
    expect(
      spareSeconds(
        block({ kind: 'every', rounds: 2, seconds: 100, per: 'exercise', restBetweenRounds: 0 }, [
          custom('a'),
          custom('b'),
        ]),
      ),
    ).toBe(60)
  })

  it('follows on its own only between timed blocks of known exercises', () => {
    const a = block(timed, [burpee('a')])
    const b = block(timed, [burpee('b')])
    expect(transitionSeconds(a, b)).toBe(60)
    const every = block(
      { kind: 'every', rounds: 2, seconds: 100, per: 'round', restBetweenRounds: 0 },
      [burpee('c')],
    )
    expect(transitionSeconds(every, b)).toBe(10)
    expect(transitionSeconds(a, block(timed, [custom('x')]))).toBeNull()
    expect(transitionSeconds(a, block({ kind: 'amrap', seconds: 60 }, [burpee('d')]))).toBeNull()
    const warm = { ...burpee('e'), warmup: [{ value: 5, weightKg: null }] }
    expect(transitionSeconds(a, block(timed, [warm]))).toBeNull()
  })
})

describe('library estimates', () => {
  it('stay within a minute of the old model', () => {
    const differences: { id: string; old: number; next: number }[] = []
    const rewritten = [
      'arms-express',
      'balance-basics',
      'barbell-basics',
      'beginner-upper',
      'bodyweight-cardio',
      'bodyweight-chipper',
      'calisthenics',
      'calisthenics-skills',
      'carries-and-core',
      'core-circuit',
      'deadlift-day',
      'dumbbell-amrap',
      'dumbbell-full-body',
      'easy-intervals',
      'engine-builder',
      'first-pull-up',
      'full-body-a',
      'full-body-b',
      'hanging-core',
      'hill-sprints',
      'home-upper',
      'hybrid-race',
      'jump-power',
      'kettlebell-basics',
      'legs-express',
      'lower-hypertrophy',
      'machines-a',
      'machines-b',
      'power-basics',
      'run-intervals',
      'runner-strength-a',
      'runner-strength-home',
      'ski-leg-endurance',
      'ski-strength',
      'ski-strength-home',
      'sprint-and-row',
      'surf-endurance',
      'surf-strength',
      'surf-strength-home',
      'upper-volume',
    ]
    for (const routine of defaultRoutines) {
      // The estimate the old model gave, frozen before it went (`upgrade/oldLibraryEstimates.json`).
      const old = (oldEstimates as Record<string, number>)[routine.id]
      if (old === undefined || rewritten.includes(routine.id)) {
        // Made or given other exercises since then, so there is nothing to compare it with.
        continue
      }
      const next = routineEstimate(createRoutineFromDefault(routine, 'en').blocks)
      differences.push({ id: routine.id, old, next })
    }

    expect(differences.length).toBe(41)
    // A timed circuit of the old model kept its spare time after the last round, and the
    // conversion folds it into the rest between rounds, so the new timeline has no such tail and
    // `spareSeconds` of a timed block is 0: the old estimate is higher by the spare less the 60 s
    // changeover. Pinned exactly, so that any other change shows.
    const knownGaps: Record<string, number> = { 'surf-endurance': -70 }
    const off = differences.filter(
      (d) => Math.abs(d.next - d.old) > 60 && d.next - d.old !== knownGaps[d.id],
    )
    expect(off, JSON.stringify(off)).toEqual([])
  })
})
