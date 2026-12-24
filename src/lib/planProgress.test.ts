// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  addDays,
  daysBetween,
  isoWeekday,
  localDateKey,
  dayHistoryAfterEdit,
  dayHistoryAfterRestore,
  planAdherence,
  planMissedSlot,
  stampSessionDates,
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

    expect(week[0]?.state).toBe('before')
    expect(week[1]?.state).toBe('before')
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
    expect(planNextSlot(plan(), [], '2026-01-05')).toMatchObject({ weekIndex: 1, weekday: 1 })
    expect(planNextSlot(plan(), [session('plan-1', 1, 1)], '2026-01-05')).toMatchObject({
      weekIndex: 1,
      weekday: 3,
    })
  })

  it('looks into the next week when this one is done', () => {
    const sessions = [session('plan-1', 1, 1), session('plan-1', 1, 3), session('plan-1', 1, 5)]

    expect(planNextSlot(plan(), sessions, '2026-01-09')).toMatchObject({
      weekIndex: 2,
      weekday: 1,
    })
  })

  it('keeps returning slots far into the plan', () => {
    expect(planNextSlot(plan(), [], '2026-02-02')).toMatchObject({ weekIndex: 5, weekday: 1 })
  })
})

describe('plan edits never rewrite the past', () => {
  const today = '2026-01-21' // Wednesday of week 3

  it('matches a dated session by its date, so a new start date does not move it', () => {
    const logged = session('plan-1', 2, 1)
    logged.plan = { planId: 'plan-1', planName: '', weekIndex: 2, weekday: 1, date: '2026-01-12' }

    expect(planWeek(plan(), [logged], '2026-01-14')[0]?.state).toBe('done')
    expect(planWeek(plan({ startDate: '2026-01-12' }), [logged], today)[0]?.state).toBe('missed')
  })

  it('dates older sessions from the plan they were logged under', () => {
    const stamped = stampSessionDates([session('plan-1', 2, 3)], plan())

    expect(stamped?.[0]?.plan?.date).toBe('2026-01-14')
    expect(stampSessionDates(stamped ?? [], plan())).toBeNull()
  })

  it('applies new days from the day of the edit', () => {
    const before = plan()
    const days = [...before.days, { weekday: 2, routineId: 'lower' }]
    const edited = plan({ days, dayHistory: dayHistoryAfterEdit(before, days, today) })

    expect(planAdherence(edited, [], today).planned).toBe(planAdherence(before, [], today).planned)
    expect(planNextSlot(edited, [], '2026-01-27')?.weekday).toBe(2)
  })

  it('stops counting at the archive date and offers nothing next', () => {
    const archived = plan({ status: 'archived', archivedAt: '2026-01-09' })

    expect(planAdherence(archived, [], '2026-03-01').planned).toBe(3)
    expect(planNextSlot(archived, [], '2026-03-01')).toBeNull()

    const restored = plan({ dayHistory: dayHistoryAfterRestore(archived, '2026-03-02') })
    // Three slots before archiving, and the Monday of the restore.
    expect(planAdherence(restored, [], '2026-03-02').planned).toBe(4)
  })

  it('reports the last planned day when it was missed', () => {
    expect(planMissedSlot(plan(), [], '2026-01-22')).toMatchObject({ weekIndex: 3, weekday: 3 })
    expect(planMissedSlot(plan(), [session('plan-1', 3, 3)], '2026-01-22')).toBeNull()
    expect(planMissedSlot(plan(), [], START)).toBeNull()
  })

  it('labels the days of the first week before the start', () => {
    const week = planWeek(plan({ startDate: '2026-01-07' }), [], '2026-01-07')

    expect(week[0]?.state).toBe('before')
  })
})

describe('impossible date keys', () => {
  it('are not read as a day', () => {
    expect(daysBetween('2026-02-31', '2026-03-03')).toBe(0)
    expect(isoWeekday('2026-13-01')).toBe(1)
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2)
  })
})
