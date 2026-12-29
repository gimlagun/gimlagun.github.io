// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { formatAmount, formatMetricValue, isMetric } from './metrics'

describe('metrics', () => {
  it('formats each metric with its unit', () => {
    expect(formatMetricValue('reps', 10)).toBe('10')
    expect(formatMetricValue('time', 45)).toBe('45 s')
    expect(formatMetricValue('time', 300)).toBe('5 min')
    expect(formatMetricValue('distance', 400)).toBe('400 m')
    expect(formatMetricValue('calories', 12)).toBe('12 kcal')
  })

  it('renders a dash for missing values', () => {
    expect(formatMetricValue('reps', null)).toBe('–')
  })

  it('recognizes supported metrics', () => {
    expect(isMetric('time')).toBe(true)
    expect(isMetric('pace')).toBe(false)
  })
})

describe('formatAmount', () => {
  it('reads a number, a range, an open range and as many as possible', () => {
    expect(formatAmount('reps', 10)).toBe('10')
    expect(formatAmount('reps', { min: 8, max: 12 })).toBe('8–12')
    expect(formatAmount('reps', { min: 5, max: null })).toBe('5+')
    expect(formatAmount('time', { min: 30, max: 60 })).toBe('30 s–60 s')
    expect(formatAmount('time', null)).toBe('–')
  })
})
