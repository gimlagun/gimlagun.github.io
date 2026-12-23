// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  addDays,
  daysBetween,
  isoWeekday,
  localDateKey,
  planAdherence,
  planNextSlot,
  planTodaySlot,
  planWeek,
  planWeekIndex,
} from './planProgress'
import type { TrainingPlan } from './plans'
import type { WorkoutSession } from './routines'

const START = '2026-01-05' // Monday

function plan(overrides: Partial<TrainingPlan> = {}): TrainingPlan {
  return {
    id: 'plan-1',
    name: 'Upper / Lower',
    description: '',
    startDate: START,
    days: [
      { weekday: 1, routineId: 'upper' },
      { weekday: 3, routineId: 'lower' },
      { weekday: 5, routineId: 'upper' },
    ],
    status: 'active',
    generator: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function session(planId: string, weekIndex: number, weekday: number): WorkoutSession {
  return {
    id: `session-${weekIndex}-${weekday}`,
    routineId: 'upper',
    routineName: 'Upper',
    startedAt: '2026-01-05T18:00:00.000Z',
    finishedAt: '2026-01-05T18:42:00.000Z',
    durationSeconds: 2520,
    prescription: [],
    items: [],
    plan: { planId, planName: 'Upper / Lower', weekIndex, weekday },
    notes: '',
  }
}

describe('plan date helpers', () => {
  it('works on local date keys', () => {
    expect(localDateKey(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(addDays('2026-01-05', 30)).toBe('2026-02-04')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(daysBetween('2026-01-05', '2026-01-12')).toBe(7)
    expect(isoWeekday('2026-01-05')).toBe(1)
    expect(isoWeekday('2026-01-11')).toBe(7)
  })
})

describe('plan week index', () => {
  it('is null before the start and counts calendar weeks from the first one', () => {
    expect(planWeekIndex(plan(), '2026-01-04')).toBeNull()
    expect(planWeekIndex(plan(), '2026-01-05')).toBe(1)
    expect(planWeekIndex(plan(), '2026-01-11')).toBe(1)
    expect(planWeekIndex(plan(), '2026-01-12')).toBe(2)
  })

  it('keeps counting weeks with no end', () => {
    expect(planWeekIndex(plan(), '2026-02-02')).toBe(5)
    expect(planWeekIndex(plan(), '2027-01-04')).toBe(53)
  })

  it('anchors weeks to the Monday of the start date even for a mid-week start', () => {
    const midWeek = plan({ startDate: '2026-01-07' }) // Wednesday
    expect(planWeekIndex(midWeek, '2026-01-09')).toBe(1)
    expect(planWeekIndex(midWeek, '2026-01-12')).toBe(2)
  })
})

describe('plan week', () => {
  it('labels rest, today, upcoming and missed slots', () => {
    const week = planWeek(plan(), [], '2026-01-07') // Wednesday

    expect(week.map((slot) => slot.state)).toEqual([
      'missed',
      'rest',
      'today',
      'rest',
      'upcoming',
      'rest',
      'rest',
    ])
  })

  it('marks a slot done from a matching session and ignores others', () => {
    const week = planWeek(plan(), [session('plan-1', 1, 1), session('other', 1, 3)], '2026-01-07')

    expect(week[0]?.state).toBe('done')
    expect(week[2]?.state).toBe('today')
  })

  it('counts a slot once even with several sessions on the same day', () => {
    const week = planWeek(plan(), [session('plan-1', 1, 1), session('plan-1', 1, 1)], '2026-01-07')

    expect(week[0]?.state).toBe('done')
  })

  it('does not plan days before the start date', () => {
    const week = planWeek(plan({ startDate: '2026-01-07' }), [], '2026-01-07')

    expect(week[0]?.state).toBe('rest')
    expect(week[1]?.state).toBe('rest')
    expect(week[2]?.state).toBe('today')
  })
})

describe('plan today slot', () => {
  it('returns the slot of today when a routine is planned', () => {
    expect(planTodaySlot(plan(), [], '2026-01-07')?.routineId).toBe('lower')
    expect(planTodaySlot(plan(), [], '2026-01-05')?.state).toBe('today')
  })

  it('is null on rest days, before the start and without a routine', () => {
    expect(planTodaySlot(plan(), [], '2026-01-06')).toBeNull() // Tuesday: rest
    expect(planTodaySlot(plan(), [], '2026-01-01')).toBeNull() // before the start
    expect(planTodaySlot(plan({ days: [] }), [], '2026-01-05')).toBeNull()
  })

  it('keeps the slot of today once its session is done', () => {
    const slot = planTodaySlot(plan(), [session('plan-1', 1, 1)], '2026-01-05')

    expect(slot?.state).toBe('done')
    expect(slot?.routineId).toBe('upper')
  })
})

describe('plan adherence', () => {
  it('counts elapsed planned slots and the ones that were done', () => {
    const adherence = planAdherence(plan(), [session('plan-1', 1, 1)], '2026-01-09')

    // Week 1: Monday, Wednesday, Friday have passed by Friday.
    expect(adherence).toEqual({ planned: 3, done: 1, rate: 1 / 3 })
  })

  it('skips the days of the first week that predate the start date', () => {
    const adherence = planAdherence(
      plan({ startDate: '2026-01-07' }),
      [],
      '2026-01-09', // Friday of the same week
    )

    // Monday is before the start; Wednesday and Friday are planned.
    expect(adherence.planned).toBe(2)
    expect(adherence.done).toBe(0)
  })

  it('is empty before the plan starts', () => {
    expect(planAdherence(plan(), [], '2026-01-01')).toEqual({ planned: 0, done: 0, rate: 0 })
  })
})

describe('plan next slot', () => {
  it('returns the first open slot from today', () => {
    expect(planNextSlot(plan(), [], '2026-01-05')).toEqual({ weekIndex: 1, weekday: 1 })
    expect(planNextSlot(plan(), [session('plan-1', 1, 1)], '2026-01-05')).toEqual({
      weekIndex: 1,
      weekday: 3,
    })
  })

  it('looks into the next week when this one is done', () => {
    const sessions = [session('plan-1', 1, 1), session('plan-1', 1, 3), session('plan-1', 1, 5)]

    expect(planNextSlot(plan(), sessions, '2026-01-09')).toEqual({
      weekIndex: 2,
      weekday: 1,
    })
  })

  it('keeps returning slots far into the plan', () => {
    expect(planNextSlot(plan(), [], '2026-02-02')).toEqual({ weekIndex: 5, weekday: 1 })
  })
})
