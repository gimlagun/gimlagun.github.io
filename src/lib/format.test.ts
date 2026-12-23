import { describe, expect, it } from 'vitest'
import { formatDistance, formatDuration, formatEstimate } from './format'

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

describe('formatEstimate', () => {
  it('rounds to whole minutes with an approximate marker', () => {
    expect(formatEstimate(0)).toBe('≈ 0:00')
    expect(formatEstimate(30)).toBe('≈ 1:00')
    expect(formatEstimate(2690)).toBe('≈ 45:00')
    expect(formatEstimate(5400)).toBe('≈ 1:30:00')
  })
})

describe('formatDistance', () => {
  it('keeps small distances in meters', () => {
    expect(formatDistance(400)).toBe('400 m')
  })

  it('switches to kilometers past 1000 m', () => {
    expect(formatDistance(5200)).toBe('5.2 km')
    expect(formatDistance(1000)).toBe('1 km')
  })
})
