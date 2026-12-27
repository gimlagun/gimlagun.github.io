// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { WorkoutSession } from './routines'
import { trainingBreak } from './trainingBreak'

const now = new Date(2026, 5, 30, 9)

function sessions(...agos: number[]): WorkoutSession[] {
  return agos.map((ago) => {
    const at = new Date(2026, 5, 30 - ago, 20).toISOString()
    return {
      id: String(ago),
      routineId: 'routine',
      routineName: 'Routine',
      startedAt: at,
      finishedAt: at,
      durationSeconds: 60,
      prescription: [],
      items: [],
      plan: null,
      notes: '',
    }
  })
}

describe('trainingBreak', () => {
  it('starts after four weeks without a session', () => {
    expect(trainingBreak(sessions(27, 30), now)).toBeNull()
    expect(trainingBreak(sessions(28, 30), now)).toEqual({ since: '2026-06-02' })
  })

  it('stays the same break for two weeks after the first session back', () => {
    expect(trainingBreak(sessions(0, 30), now)).toEqual({ since: '2026-05-31' })
    expect(trainingBreak(sessions(2, 7, 14, 42), now)).toEqual({ since: '2026-05-19' })
    expect(trainingBreak(sessions(2, 7, 15, 43), now)).toBeNull()
  })

  it('is none for who is new or trains now and then', () => {
    expect(trainingBreak([], now)).toBeNull()
    expect(trainingBreak(sessions(0), now)).toBeNull()
    expect(trainingBreak(sessions(3, 20, 40), now)).toBeNull()
  })
})
