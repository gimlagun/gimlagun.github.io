import { describe, expect, it } from 'vitest'
import { createExercise, createTarget } from './blockHelpers'
import {
  alternatingExerciseIds,
  catalogExercise,
  exerciseEquipment,
  namedCatalogRef,
  resolveSides,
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

describe('sides', () => {
  it('are decided by the catalog, and by the user only for free text', () => {
    const sides = (ref: ReturnType<typeof catalogExerciseRef>, own: 'together' | 'inTurn') =>
      resolveSides({ ref, sides: own })

    expect(sides(catalogExerciseRef('push-up'), 'inTurn')).toBe('together')
    expect(sides(catalogExerciseRef('side-plank'), 'together')).toBe('inTurn')
    for (const id of alternatingExerciseIds) {
      expect(sides(catalogExerciseRef(id), 'together')).toBe('alternating')
      // One stored as one side after the other keeps the times it has.
      expect(sides(catalogExerciseRef(id), 'inTurn')).toBe('inTurn')
    }
    expect(sides(customExerciseRef('Custom move'), 'inTurn')).toBe('inTurn')
    expect(sides(customExerciseRef('Custom move'), 'together')).toBe('together')
  })
})

describe('equipment of an exercise', () => {
  it('adds the optional gear when a target has a weight', () => {
    const ref = catalogExerciseRef('push-up')
    const entry = catalogExercise(ref)
    const light = createExercise({ ref, targets: [createTarget()] })
    const loaded = createExercise({
      ref,
      targets: [createTarget(), createTarget({ weightKg: 10 })],
    })

    expect(exerciseEquipment(light)).toEqual(entry?.equipment)
    expect(exerciseEquipment(loaded)).toEqual([
      ...(entry?.equipment ?? []),
      ...(entry?.optionalEquipment ?? []),
    ])
    expect(exerciseEquipment(createExercise({ ref: customExerciseRef('Custom move') }))).toEqual([])
  })
})

describe('a catalog exercise with a name of its own', () => {
  it('is a rename only when the name is not the catalog one in any language', () => {
    expect(namedCatalogRef('bench-press', 'Bench press')).toEqual(catalogExerciseRef('bench-press'))
    expect(namedCatalogRef('bench-press', ' Press de banca ')).toEqual(
      catalogExerciseRef('bench-press'),
    )
    expect(namedCatalogRef('bench-press', '')).toEqual(catalogExerciseRef('bench-press'))
    expect(namedCatalogRef('bench-press', 'My press')).toEqual(
      catalogExerciseRef('bench-press', 'My press'),
    )
  })
})
