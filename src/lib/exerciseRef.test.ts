import { describe, expect, it } from 'vitest'
import {
  catalogExercise,
  exerciseCatalogId,
  exerciseDescription,
  exerciseLoadKind,
  exerciseTakesWarmup,
  exerciseTakesWeight,
  exerciseName,
} from './exerciseRef'
import { catalogExerciseRef, customExerciseRef } from './routines'

describe('exercise refs', () => {
  it('resolves the catalog name in the given language', () => {
    expect(exerciseName(catalogExerciseRef('bench-press'), 'en')).toBe('Bench press')
    expect(exerciseName(catalogExerciseRef('bench-press'), 'es')).toBe('Press de banca')
  })

  it('keeps a user rename over the catalog name', () => {
    expect(exerciseName(catalogExerciseRef('bench-press', 'My press'), 'es')).toBe('My press')
  })

  it('falls back to the catalog id when the entry is gone', () => {
    const ref = catalogExerciseRef('not-an-exercise')
    expect(catalogExercise(ref)).toBeUndefined()
    expect(exerciseName(ref, 'en')).toBe('not-an-exercise')
    expect(exerciseDescription(ref, 'en')).toBe('')
  })

  it('keeps free text self-contained', () => {
    const ref = customExerciseRef('Custom move', 'Keep the back flat.')
    expect(exerciseCatalogId(ref)).toBeNull()
    expect(exerciseName(ref, 'es')).toBe('Custom move')
    expect(exerciseDescription(ref, 'es')).toBe('Keep the back flat.')
  })

  it('reads the load kind from the catalog equipment', () => {
    expect(exerciseLoadKind(catalogExerciseRef('bench-press'))).toBe('external')
    expect(exerciseLoadKind(catalogExerciseRef('push-up'))).toBe('bodyweight')
    expect(exerciseLoadKind(customExerciseRef('Custom move'))).toBe('external')
  })

  it('asks for no weight on bands, rowers and the like, unless there is one', () => {
    for (const id of ['rowing', 'assault-bike', 'jump-rope', 'ab-wheel-rollout', 'pallof-press']) {
      expect(exerciseTakesWeight(catalogExerciseRef(id)), id).toBe(false)
    }
    expect(exerciseTakesWeight(catalogExerciseRef('pallof-press'), 10)).toBe(true)
    expect(exerciseTakesWeight(catalogExerciseRef('push-up'))).toBe(true)
    expect(exerciseTakesWeight(customExerciseRef('Custom move'))).toBe(true)
  })

  it('asks for no weight on stretches, unloaded cardio and core drills', () => {
    for (const id of ['cat-cow', 'wall-angel', 'running', 'jumping-jack', 'dead-bug', 'bird-dog']) {
      expect(exerciseTakesWeight(catalogExerciseRef(id)), id).toBe(false)
    }
    for (const id of ['devil-press', 'medicine-ball-slam', 'plank', 'pull-up', 'air-squat']) {
      expect(exerciseTakesWeight(catalogExerciseRef(id)), id).toBe(true)
    }
    expect(exerciseTakesWeight(catalogExerciseRef('dead-bug'), 4)).toBe(true)
  })

  it('asks for no weight on an incline push-up: with a load, the push-up is the one to do', () => {
    expect(exerciseTakesWeight(catalogExerciseRef('incline-push-up'))).toBe(false)
  })

  it('takes warm-up sets only where there is a load to ramp up to', () => {
    for (const id of ['back-squat', 'leg-press', 'lat-pulldown', 'barbell-curl', 'pull-up']) {
      expect(exerciseTakesWarmup(catalogExerciseRef(id)), id).toBe(true)
    }
    for (const id of ['push-up', 'plank', 'running', 'cat-cow', 'band-row', 'devil-press']) {
      expect(exerciseTakesWarmup(catalogExerciseRef(id)), id).toBe(false)
    }
    expect(exerciseTakesWarmup(catalogExerciseRef('wrist-curl'))).toBe(false)
    expect(exerciseTakesWarmup(customExerciseRef('Custom move'))).toBe(true)
  })
})
