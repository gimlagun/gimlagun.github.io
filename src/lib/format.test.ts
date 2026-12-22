import { describe, expect, it } from 'vitest'
import { formatDuration } from './format'

describe('formatDuration', () => {
  it('formats minutes and seconds', () => {
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(65)).toBe('1:05')
  })

  it('adds hours when needed', () => {
    expect(formatDuration(3661)).toBe('1:01:01')
  })

  it('clamps negative values', () => {
    expect(formatDuration(-10)).toBe('0:00')
  })
})
