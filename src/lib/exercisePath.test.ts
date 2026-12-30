import { describe, expect, it } from 'vitest'
import { exercisePath } from './exercisePath'

describe('exercisePath', () => {
  it('uses the catalog id', () => {
    expect(exercisePath('bench-press')).toBe('/progress/bench-press')
  })

  it('never writes a typed name in the address', () => {
    const path = exercisePath('name:rehab 100% / knee?')
    expect(path).toMatch(/^\/progress\/own-[a-z0-9]+$/)
    expect(path).toBe(exercisePath('name:rehab 100% / knee?'))
    expect(path).not.toBe(exercisePath('name:rehab 100% / knee'))
  })
})
