import { describe, expect, it } from 'vitest'
import { weightInputStep } from './weightInput'

const catalog = (catalogId: string) => ({ source: 'catalog' as const, catalogId, name: null })

describe('weightInputStep', () => {
  it('moves dumbbells by half a kilo and the rest by plates', () => {
    expect(weightInputStep(catalog('single-arm-dumbbell-row'), 'kg')).toBe(0.5)
    expect(weightInputStep(catalog('single-arm-dumbbell-row'), 'lb')).toBe(1)
    expect(weightInputStep(catalog('barbell-row'), 'kg')).toBe(2.5)
    expect(weightInputStep(catalog('barbell-row'), 'lb')).toBe(5)
    expect(weightInputStep({ source: 'custom', name: 'Squat', description: '' }, 'kg')).toBe(2.5)
    expect(weightInputStep(undefined, 'kg')).toBe(2.5)
  })
})
