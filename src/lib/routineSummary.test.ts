import { describe, expect, it } from 'vitest'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import { routineExerciseNames, routineFigureId } from './routineSummary'
import type { RoutineBlock } from './routines'

const interval: RoutineBlock = {
  id: 'i',
  kind: 'interval',
  name: 'Sprints',
  catalogId: 'running',
  rounds: 4,
  work: { metric: 'time', value: 30 },
  restSeconds: 60,
}

describe('routineSummary', () => {
  it('lists each exercise once, in order, and names interval blocks by themselves', () => {
    const push = defaultRoutines.find((routine) => routine.id === 'push-day')
    const blocks = push ? createRoutineFromDefault(push, 'en').blocks : []
    const names = routineExerciseNames([...blocks, ...blocks, interval], 'en')

    expect(names.length).toBeGreaterThan(1)
    expect(new Set(names).size).toBe(names.length)
    expect(names.at(-1)).toBe('Sprints')
    expect(routineExerciseNames([], 'en')).toEqual([])
  })

  it('takes the figure from the first exercise with a catalog id', () => {
    expect(routineFigureId([interval])).toBe('running')
    expect(routineFigureId([{ ...interval, catalogId: undefined }])).toBeNull()
    expect(routineFigureId([])).toBeNull()

    const push = defaultRoutines.find((routine) => routine.id === 'push-day')
    const blocks = push ? createRoutineFromDefault(push, 'en').blocks : []
    expect(routineFigureId(blocks)).toEqual(expect.any(String))
  })
})
