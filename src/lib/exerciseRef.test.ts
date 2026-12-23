import { describe, expect, it } from 'vitest'
import {
  catalogExercise,
  exerciseCatalogId,
  exerciseDescription,
  exerciseLoadKind,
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
})
