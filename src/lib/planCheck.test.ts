import { describe, expect, it } from 'vitest'
import { testPlan } from '@/test/plans'
import type { LoggedResult } from './loggedResults'
import { availableChecks, checkChange, checkState, toLoggedMeters } from './planCheck'
import type { ProfileAnswers } from './profile'
import { isTrainingPlan } from './validators'

function profile(answers: Partial<ProfileAnswers>): ProfileAnswers {
  return {
    experience: null,
    equipment: null,
    easeOn: null,
    balance: null,
    otherCardio: null,
    sports: null,
    birthYear: null,
    bodyWeightKg: null,
    ...answers,
  }
}

const at = (day: string) => `${day}T12:00:00.000Z`
const workout = (day: string) => ({ routineId: 'routine-1', finishedAt: at(day) })
const result = (id: string, day: string, value: number): LoggedResult => ({
  id,
  exerciseName: 'Longest jump',
  catalogId: null,
  metric: 'distance',
  sets: [{ value, weightKg: null }],
  performedAt: at(day),
  createdAt: at(day),
})
const trained = profile({ experience: 'intermediate' })
const measured = testPlan({ check: { test: 'jump', resultIds: ['a', 'b'] } })

describe('the checks somebody can do', () => {
  it('has a jump only for a known level over beginner', () => {
    expect(availableChecks(testPlan(), null)).not.toContain('jump')
    expect(availableChecks(testPlan(), profile({ experience: 'beginner' }))).not.toContain('jump')
    expect(availableChecks(testPlan(), trained)).toContain('jump')
  })

  it('leaves out what the user goes easy on', () => {
    const checks = (easeOn: ProfileAnswers['easeOn']) =>
      availableChecks(testPlan(), { ...trained, easeOn })
    expect(checks(['jumping'])).not.toContain('jump')
    expect(checks(['knees'])).toEqual(['walk', 'row', 'bike'])
    expect(checks(['lower-back'])).not.toContain('row')
  })

  it('has machines only for who has them, when that is known', () => {
    expect(availableChecks(testPlan(), profile({ equipment: ['bodyweight'] }))).toEqual([
      'run',
      'walk',
    ])
  })
})

describe('comparing two results', () => {
  it('takes a small difference for none', () => {
    expect(checkChange('jump', 180, 189)).toBe('same')
    expect(checkChange('jump', 180, 190)).toBe('more')
    expect(checkChange('jump', 180, 170)).toBe('less')
    expect(checkChange('row', 2400, 2519)).toBe('same')
    expect(checkChange('row', 2400, 2520)).toBe('more')
    expect(checkChange('row', 2400, 2280)).toBe('less')
  })
})

describe('where a plan is with its check', () => {
  it('waits for the first workout before the home brings it up, and only while the plan is new', () => {
    const state = (sessions: ReturnType<typeof workout>[], today: string) =>
      checkState(testPlan(), sessions, [], trained, today)
    expect(state([], '2026-01-02')).toMatchObject({ step: 'offer', remind: false })
    expect(state([workout('2026-01-02')], '2026-01-02')).toMatchObject({ remind: true })
    expect(state([workout('2026-01-02')], '2026-01-15')).toMatchObject({ remind: true })
    expect(state([workout('2026-01-02')], '2026-01-16')).toMatchObject({ remind: false })
  })

  it('shows nothing again after a no', () => {
    const plan = testPlan({ check: null })
    expect(checkState(plan, [workout('2026-01-02')], [], trained, '2026-01-03')).toBeNull()
    expect(checkState(plan, [], [], trained, '2026-12-03')).toBeNull()
  })

  it('comes back four weeks after the first result, and at home only after some workouts', () => {
    const first = [result('a', '2026-01-03', 1.8)]
    const workouts = ['05', '08', '12', '15'].map((day) => workout(`2026-01-${day}`))
    const state = (sessions: typeof workouts, today: string) =>
      checkState(measured, sessions, first, trained, today)

    expect(state(workouts, '2026-01-30')).toMatchObject({ step: 'wait', from: '2026-01-31' })
    expect(state(workouts, '2026-01-31')).toMatchObject({ step: 'second', remind: true })
    expect(state(workouts.slice(1), '2026-01-31')).toMatchObject({ step: 'second', remind: false })
  })

  it('ends with both results, whatever order they are stored in', () => {
    const results = [result('b', '2026-02-02', 1.93), result('a', '2026-01-03', 1.8)]
    expect(checkState(measured, [], results, trained, '2026-02-02')).toMatchObject({
      step: 'done',
      first: { value: 180 },
      second: { value: 193 },
      change: 'more',
      remind: false,
    })
  })

  it('asks for a result again when it was deleted from the log', () => {
    expect(checkState(measured, [], [], trained, '2026-01-05')).toMatchObject({ step: 'first' })
  })

  it('stops asking for a jump once the user goes easy on jumps', () => {
    const careful = { ...trained, easeOn: ['jumping' as const] }
    const first = [result('a', '2026-01-03', 1.8)]
    expect(checkState(measured, [], [], careful, '2026-01-05')).toMatchObject({ step: 'offer' })
    expect(checkState(measured, [], first, careful, '2026-02-05')).toBeNull()
  })
})

it('logs a jump in meters', () => {
  expect(toLoggedMeters('jump', 185)).toBe(1.85)
  expect(toLoggedMeters('row', 2400)).toBe(2400)
})

it('stores a plan with a check, a no or neither, and nothing else', () => {
  expect(isTrainingPlan(testPlan())).toBe(true)
  expect(isTrainingPlan(testPlan({ check: null }))).toBe(true)
  expect(isTrainingPlan(measured)).toBe(true)
  expect(isTrainingPlan({ ...testPlan(), check: { test: 'swim', resultIds: [] } })).toBe(false)
})
