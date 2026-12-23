// @vitest-environment node
import { describe, expect, it } from 'vitest'
import i18n from '@/i18n'
import { exerciseSearchIndex, searchExercises } from './exerciseSearch'

const translate = (key: string) => i18n.t(key) as string

describe('exerciseSearch', () => {
  it('finds exercises by name, muscle, sport and equipment', () => {
    const index = exerciseSearchIndex('en', translate)

    expect(searchExercises(index, 'bench', []).map((entry) => entry.id)).toContain('bench-press')
    expect(searchExercises(index, 'glutes', []).map((entry) => entry.id)).toContain('back-squat')
    expect(searchExercises(index, 'climbing', []).map((entry) => entry.id)).toContain('pull-up')
    expect(searchExercises(index, 'pull-up bar', []).map((entry) => entry.id)).toContain('pull-up')
  })

  it('forgives spelling variants', () => {
    const index = exerciseSearchIndex('en', translate)

    expect(searchExercises(index, 'pushup', []).map((entry) => entry.id)).toContain('push-up')
    expect(searchExercises(index, 'dumbell bench', []).map((entry) => entry.id)).toContain(
      'dumbbell-bench-press',
    )
  })

  it('requires every query word', () => {
    const index = exerciseSearchIndex('en', translate)

    expect(searchExercises(index, 'bench press', []).map((entry) => entry.id)).toContain(
      'bench-press',
    )
    expect(searchExercises(index, 'bench zzzz', [])).toEqual([])
  })

  it('applies the category facet', () => {
    const index = exerciseSearchIndex('en', translate)
    const chest = searchExercises(index, '', ['chest'])

    expect(chest.length).toBeGreaterThan(0)
    expect(chest.every((exercise) => exercise.category === 'chest')).toBe(true)
  })

  it('builds the index once per language', () => {
    const first = exerciseSearchIndex('xx-test', () => '')
    const second = exerciseSearchIndex('xx-test', () => {
      throw new Error('should not rebuild')
    })

    expect(second).toBe(first)
  })
})
