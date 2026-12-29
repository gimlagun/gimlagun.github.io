import { describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import type { Block } from './blockModel'
import { createBlock, createExercise, createTarget } from './blockHelpers'
import { catalogExerciseRef, customExerciseRef } from './routines'
import { namedCatalogRef } from './exerciseRef'
import { routineExerciseNames, routineFigureId } from './routineSummary'

const interval = (ref: ReturnType<typeof namedCatalogRef>): Block =>
  createBlock(
    { kind: 'timed', rounds: 4, workSeconds: 30, restSeconds: 60, restBetweenRounds: null },
    {
      exercises: [
        createExercise({ ref, targets: [createTarget({ metric: 'time', value: null })] }),
      ],
    },
  )

describe('routineSummary', () => {
  it('lists each exercise once, in order, and names an interval by its own name', () => {
    const push = defaultRoutines.find((routine) => routine.id === 'push-day')
    const blocks = push ? createRoutineFromDefault(push, 'en').blocks : []
    const names = routineExerciseNames(
      [...blocks, ...blocks, interval(namedCatalogRef('running', 'Sprints'))],
      'en',
    )

    expect(names.length).toBeGreaterThan(1)
    expect(new Set(names).size).toBe(names.length)
    expect(names.at(-1)).toBe('Sprints')
    expect(routineExerciseNames([], 'en')).toEqual([])
  })

  it('takes the figure from the first exercise with a catalog id', () => {
    expect(routineFigureId([interval(catalogExerciseRef('running'))])).toBe('running')
    expect(routineFigureId([interval(customExerciseRef('Sprints'))])).toBeNull()
    expect(routineFigureId([])).toBeNull()

    const push = defaultRoutines.find((routine) => routine.id === 'push-day')
    const blocks = push ? createRoutineFromDefault(push, 'en').blocks : []
    expect(routineFigureId(blocks)).toEqual(expect.any(String))
  })
})
