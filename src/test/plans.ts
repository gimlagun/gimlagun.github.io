import type { TrainingPlan } from '@/lib/plans'

/** A plan in use since the start of 2026, unless told otherwise. */
export function testPlan(overrides: Partial<TrainingPlan> = {}): TrainingPlan {
  return {
    id: 'plan-1',
    name: 'My plan',
    description: '',
    routineIds: ['routine-1'],
    timesPerWeek: 3,
    currentSince: '2026-01-01T10:00:00.000Z',
    generator: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
    ...overrides,
  }
}
