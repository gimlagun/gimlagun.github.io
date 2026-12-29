// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createBlock, createExercise } from './blockHelpers'
import { weeklyMuscleVolume } from './planVolume'
import { catalogExerciseRef } from './routines'

function sets(id: string, count: number) {
  return createBlock(
    { kind: 'untilDone', rounds: count, restBetweenExercises: 0, restBetweenRounds: 90 },
    { exercises: [createExercise({ ref: catalogExerciseRef(id) })] },
  )
}

describe('weeklyMuscleVolume', () => {
  it('counts secondary muscles as half sets and adds up across routines', () => {
    const volume = weeklyMuscleVolume([
      { blocks: [sets('bench-press', 3)] },
      { blocks: [sets('triceps-pushdown', 2)] },
    ])

    expect(volume).toEqual([
      { muscle: 'triceps', sets: 3.5 },
      { muscle: 'chest', sets: 3 },
      { muscle: 'front-delts', sets: 1.5 },
    ])
  })

  it('ignores cardio', () => {
    expect(weeklyMuscleVolume([{ blocks: [sets('running', 8)] }])).toEqual([])
  })

  it('ignores stretches and light work', () => {
    expect(
      weeklyMuscleVolume([{ blocks: [sets('neck-stretch', 3), sets('bird-dog', 3)] }]),
    ).toEqual([])
  })
})
