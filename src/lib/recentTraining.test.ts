// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import { recentTraining } from './recentTraining'
import {
  catalogExerciseRef,
  type Metric,
  type PerformedItem,
  type WorkoutSession,
} from './routines'

const now = new Date(2026, 5, 15, 0, 10)

function item(
  catalogId: string | null,
  completedAt: Date,
  value: number | null = 8,
): PerformedItem {
  return {
    blockId: 'block',
    exerciseName: catalogId ?? 'Mine',
    catalogId,
    roundIndex: 0,
    setIndex: 0,
    side: null,
    target: { metric: 'reps', value: 8, weightKg: null, rpe: null },
    actual: { value, weightKg: null, rpe: null, durationSeconds: null },
    completedAt: completedAt.toISOString(),
  }
}

function session(
  items: PerformedItem[],
  prescription: WorkoutSession['prescription'] = [],
): WorkoutSession {
  return {
    id: 'session',
    routineId: 'routine',
    routineName: 'Routine',
    startedAt: now.toISOString(),
    finishedAt: now.toISOString(),
    durationSeconds: 60,
    prescription,
    items,
    plan: null,
    notes: '',
  }
}

describe('recentTraining', () => {
  it('counts calendar days, not hours', () => {
    const recent = recentTraining(
      [session([item('back-squat', new Date(2026, 5, 14, 23, 50))])],
      now,
    )

    expect(recent).toMatchObject({ lower: 1 })
  })

  it('keeps the latest day of each region', () => {
    const recent = recentTraining(
      [
        session([item('bench-press', new Date(2026, 5, 10, 12))]),
        session([item('bench-press', new Date(2026, 5, 13, 12))]),
      ],
      now,
    )

    expect(recent).toMatchObject({ push: 2 })
  })

  it('ignores what was not performed, custom exercises and the future', () => {
    const recent = recentTraining(
      [
        session([
          item('back-squat', now, 0),
          item(null, now),
          item('bench-press', new Date(2026, 5, 16, 12)),
        ]),
        session([]),
      ],
      now,
    )

    expect(recent).toEqual({})
  })

  describe('the week', () => {
    const day = (ago: number) => new Date(2026, 5, 15 - ago, 0, 5)
    const on = (
      ago: number,
      items: PerformedItem[],
      prescription: WorkoutSession['prescription'] = [],
    ) => ({ ...session(items, prescription), finishedAt: day(ago).toISOString() })
    const cardio = (ago: number, seconds: number) =>
      on(ago, [
        {
          ...item('walking', day(ago), seconds),
          target: { metric: 'time', value: seconds, weightKg: null, rpe: null },
        },
      ])
    const week = (...sessions: WorkoutSession[]) => recentTraining(sessions, now).week

    it('counts the days of each region, and tells a week off from never having trained', () => {
      const days = (...sessions: WorkoutSession[]) => recentTraining(sessions, now).regionDays
      const squat = (ago: number) => on(ago, [item('back-squat', day(ago))])
      const press = on(2, [item('bench-press', day(2))])
      expect(days(squat(0), squat(0), squat(6), squat(7), press)).toEqual({
        lower: 2,
        push: 1,
        pull: 0,
      })
      expect(days(squat(40))).toEqual({ lower: 0, push: 0, pull: 0 })
      expect(days(cardio(2, 600))).toEqual({ lower: 0, push: 0, pull: 0 })
      expect(days()).toBeUndefined()
    })

    it('counts strength by days, seven of them', () => {
      const squat = (ago: number) => on(ago, [item('back-squat', day(ago))])
      expect(week(squat(0), squat(0), squat(6), squat(7))?.strengthDays).toBe(2)
      expect(week(squat(7))).toBeUndefined()
    })

    it('has cardio from a quarter of an hour in all', () => {
      expect(week(cardio(1, 600))).toEqual({ strengthDays: 0, cardio: false, mobility: false })
      expect(week(cardio(1, 600), cardio(3, 600))?.cardio).toBe(true)
    })

    it('counts a circuit of working exercises as cardio, but not a warm-up', () => {
      const circuit = (ids: string[], id = 'block'): WorkoutSession['prescription'][number] => ({
        ...createBlock(
          { kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 60 },
          { exercises: ids.map(() => createExercise()) },
        ),
        id,
      })
      const moves = ['back-squat', 'push-up', 'inverted-row']
      expect(
        week(
          on(
            1,
            moves.map((id) => item(id, day(1))),
            [circuit(moves)],
          ),
        ),
      ).toMatchObject({ strengthDays: 1, cardio: true })

      const warmup = ['cat-cow', 'ankle-rock', 'wall-slide']
      const lifts = Array.from({ length: 6 }, () => ({
        ...item('back-squat', day(1)),
        blockId: 'lifts',
      }))
      expect(
        week(on(1, [...warmup.map((id) => item(id, day(1))), ...lifts], [circuit(warmup)])),
      ).toEqual({ strengthDays: 1, cardio: false, mobility: false })
    })

    it('has mobility from a session of it, not from the warm-up of a walk', () => {
      const moves = ['cat-cow', 'ankle-rock', 'wall-slide'].map((id) => item(id, day(1)))
      expect(week(on(1, moves))?.mobility).toBe(true)
      expect(week(on(1, [...moves, ...cardio(1, 1800).items]))?.mobility).toBe(false)
    })
  })

  it('reads the exercise from the item, whatever name it carries', () => {
    const recent = recentTraining(
      [session([{ ...item('back-squat', now), exerciseName: 'Squats' }])],
      now,
    )

    expect(recent).toMatchObject({ lower: 0 })
  })

  it('counts work on the clock with as much work as rest, and amraps, as conditioning', () => {
    const block = (format: Parameters<typeof createBlock>[0]) =>
      createBlock(format, { id: 'block', exercises: [createExercise()] })
    const moves = ['back-squat', 'push-up', 'inverted-row'].map((id) => item(id, now))
    const week = (prescription: WorkoutSession['prescription']) =>
      recentTraining([session(moves, prescription)], now).week?.cardio

    expect(
      week([
        block({
          kind: 'timed',
          rounds: 8,
          workSeconds: 20,
          restSeconds: 10,
          restBetweenRounds: null,
        }),
      ]),
    ).toBe(true)
    expect(week([block({ kind: 'amrap', seconds: 600 })])).toBe(true)
    expect(
      week([
        block({
          kind: 'timed',
          rounds: 3,
          workSeconds: 30,
          restSeconds: 90,
          restBetweenRounds: null,
        }),
      ]),
    ).toBe(false)
    expect(
      week([
        block({ kind: 'untilDone', rounds: 3, restBetweenExercises: 0, restBetweenRounds: 90 }),
      ]),
    ).toBe(false)
  })

  it('takes neither a hold nor a loaded carry as conditioning, but does take a run', () => {
    const cardioOf = (id: string, format: Parameters<typeof createBlock>[0], metric: Metric) => {
      const exercise = createExercise({
        ref: catalogExerciseRef(id),
        targets: [createTarget({ metric, value: metric === 'time' ? null : 40 })],
      })
      return recentTraining(
        [
          session(
            [item('back-squat', now)],
            [createBlock(format, { id: 'block', exercises: [exercise] })],
          ),
        ],
        now,
      ).week?.cardio
    }
    const timed = {
      kind: 'timed',
      rounds: 4,
      workSeconds: 30,
      restSeconds: 30,
      restBetweenRounds: null,
    } as const
    const untilDone = {
      kind: 'untilDone',
      rounds: 4,
      restBetweenExercises: 0,
      restBetweenRounds: 60,
    } as const

    expect(cardioOf('plank', timed, 'time')).toBe(false)
    expect(cardioOf('farmer-carry', untilDone, 'distance')).toBe(false)
    expect(cardioOf('burpee', timed, 'time')).toBe(true)
    expect(cardioOf('running', untilDone, 'distance')).toBe(true)
  })
})
