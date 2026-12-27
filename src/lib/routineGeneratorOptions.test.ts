import { beforeEach, describe, expect, it } from 'vitest'
import type { GeneratorOptions } from './planGenerator'
import {
  initialRoutineRequest,
  loadRoutineGeneratorOptions,
  saveRoutineGeneratorOptions,
  type RoutineGeneratorOptions,
} from './routineGeneratorOptions'
import { writeJson } from './storage'

const options: RoutineGeneratorOptions = {
  focus: 'upper',
  goal: 'muscle',
  minutes: 45,
  experience: 'intermediate',
  equipment: ['dumbbell'],
  easeOn: ['knees'],
  seed: 7,
}

describe('routineGeneratorOptions', () => {
  beforeEach(() => localStorage.clear())

  it('gives back what was saved', () => {
    expect(loadRoutineGeneratorOptions()).toBeNull()
    saveRoutineGeneratorOptions(options)

    expect(loadRoutineGeneratorOptions()).toEqual(options)
  })

  it.each([
    { focus: 'arms' },
    { goal: 'sport' },
    { minutes: 50 },
    { experience: 'expert' },
    { equipment: ['anvil'] },
    { easeOn: 'knees' },
    { otherCardio: 'loads' },
    { sport: 'chess' },
    { seed: 1.5 },
    { seed: undefined },
  ])('rejects %o', (bad) => {
    writeJson('routineGeneratorOptions', { ...options, ...bad })

    expect(loadRoutineGeneratorOptions()).toBeNull()
  })

  it('starts from what the app knows, within its own choices', () => {
    const known: GeneratorOptions = {
      goal: 'sport',
      sport: 'running',
      experience: 'advanced',
      weekdays: [1],
      sessionMinutes: 50,
      equipment: ['barbell'],
      easeOn: [],
    }

    expect(initialRoutineRequest(known)).toEqual({
      focus: 'auto',
      goal: 'fitness',
      minutes: 45,
      experience: 'advanced',
      equipment: ['barbell'],
      easeOn: [],
    })
    expect(initialRoutineRequest({ ...known, goal: 'strength' }).goal).toBe('strength')
  })
})
