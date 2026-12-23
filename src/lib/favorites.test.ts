import { describe, expect, it } from 'vitest'
import {
  loadFavoriteExerciseKeys,
  saveFavoriteExerciseKeys,
  toggleFavoriteExerciseKey,
} from './favorites'

describe('favorite exercises', () => {
  it('round-trips through storage', () => {
    expect(loadFavoriteExerciseKeys()).toEqual([])

    saveFavoriteExerciseKeys(['pull-up', 'name:ring row'])

    expect(loadFavoriteExerciseKeys()).toEqual(['pull-up', 'name:ring row'])
  })

  it('ignores stored data that is not a list of strings', () => {
    window.localStorage.setItem('gimlagun:favoriteExercises', '{"pull-up":true}')
    expect(loadFavoriteExerciseKeys()).toEqual([])

    window.localStorage.setItem('gimlagun:favoriteExercises', '["pull-up", 3, null]')
    expect(loadFavoriteExerciseKeys()).toEqual(['pull-up'])
  })

  it('toggles a key on and off without touching the others', () => {
    const starred = toggleFavoriteExerciseKey(['deadlift'], 'pull-up')
    expect(starred).toEqual(['deadlift', 'pull-up'])
    expect(toggleFavoriteExerciseKey(starred, 'pull-up')).toEqual(['deadlift'])
  })
})
