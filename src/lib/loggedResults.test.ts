import { afterEach, describe, expect, it } from 'vitest'
import {
  appendLoggedResult,
  clearLoggedResults,
  createLoggedResult,
  loadLoggedResults,
  loggedResultItems,
  removeLoggedResult,
  saveLoggedResults,
} from './loggedResults'

afterEach(() => {
  window.localStorage.clear()
})

const input = {
  exerciseName: 'Pull-up',
  catalogId: 'pull-up',
  metric: 'reps' as const,
  sets: [
    { value: 8, weightKg: null },
    { value: 6, weightKg: 5 },
  ],
  performedAt: '2026-01-02T10:00:00.000Z',
}

describe('logged results', () => {
  it('starts empty and appends newest first', () => {
    expect(loadLoggedResults()).toEqual([])

    const first = createLoggedResult(input)
    const second = createLoggedResult({ ...input, exerciseName: 'Dip' })
    appendLoggedResult(first)
    appendLoggedResult(second)

    expect(loadLoggedResults().map((result) => result.exerciseName)).toEqual(['Dip', 'Pull-up'])
  })

  it('removes one result by id and clears them all', () => {
    const kept = createLoggedResult(input)
    const removed = createLoggedResult({ ...input, exerciseName: 'Dip' })
    saveLoggedResults([kept, removed])

    removeLoggedResult(removed.id)
    expect(loadLoggedResults()).toEqual([kept])

    clearLoggedResults()
    expect(loadLoggedResults()).toEqual([])
  })

  it('turns each set into a performed item for progress', () => {
    const result = createLoggedResult(input)
    const items = loggedResultItems(result)

    expect(items).toHaveLength(2)
    expect(items[0]).toMatchObject({
      blockId: result.id,
      exerciseName: 'Pull-up',
      catalogId: 'pull-up',
      setIndex: 0,
      target: { metric: 'reps', value: 8, weightKg: null },
      actual: { value: 8, weightKg: null },
      completedAt: '2026-01-02T10:00:00.000Z',
    })
    expect(items[1]?.actual).toEqual({
      value: 6,
      weightKg: 5,
      rpe: null,
      durationSeconds: null,
    })
  })
})
