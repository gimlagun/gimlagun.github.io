// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  formatDistance,
  formatDuration,
  estimatedMinutes,
  formatEstimate,
  formatPace,
  formatTimeSpan,
  formatTotalTime,
} from './format'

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

describe('formatTimeSpan', () => {
  it('keeps sub-minute durations in seconds', () => {
    expect(formatTimeSpan(0)).toBe('0 s')
    expect(formatTimeSpan(45)).toBe('45 s')
  })

  it('uses minutes when the duration is a whole number of minutes', () => {
    expect(formatTimeSpan(60)).toBe('1 min')
    expect(formatTimeSpan(120)).toBe('2 min')
  })

  it('combines minutes and seconds when it does not round to minutes', () => {
    expect(formatTimeSpan(90)).toBe('1 min 30 s')
    expect(formatTimeSpan(125)).toBe('2 min 5 s')
  })

  it('adds hours for long durations', () => {
    expect(formatTimeSpan(3600)).toBe('1 h')
    expect(formatTimeSpan(5400)).toBe('1 h 30 min')
    expect(formatTimeSpan(3661)).toBe('1 h 1 min 1 s')
  })
})

describe('formatTotalTime', () => {
  it('leaves the seconds out of anything over a minute', () => {
    expect(formatTotalTime(50_400)).toBe('14 h')
    expect(formatTotalTime(51_610)).toBe('14 h 20 min')
    expect(formatTotalTime(3_599)).toBe('1 h')
    expect(formatTotalTime(12)).toBe('12 s')
  })
})

describe('formatEstimate', () => {
  it('rounds up to five-minute steps with an approximate marker', () => {
    expect(formatEstimate(0)).toBe('0 s')
    expect(formatEstimate(30)).toBe('5 min')
    expect(formatEstimate(2690)).toBe('45 min')
    expect(formatEstimate(2701)).toBe('50 min')
    expect(formatEstimate(5400)).toBe('1 h 30 min')
  })
})

describe('estimatedMinutes', () => {
  it('rounds up to the next five minutes', () => {
    expect(estimatedMinutes(0)).toBe(0)
    expect(estimatedMinutes(60)).toBe(5)
    expect(estimatedMinutes(1200)).toBe(20)
    expect(estimatedMinutes(1201)).toBe(25)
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

describe('formatPace', () => {
  it('turns a timed distance into a per-kilometer pace', () => {
    expect(formatPace(1620, 5000)).toBe('5:24 /km')
    expect(formatPace(600, 2000)).toBe('5:00 /km')
  })

  it('has no pace without a time or a distance', () => {
    expect(formatPace(0, 5000)).toBeNull()
    expect(formatPace(600, 0)).toBeNull()
  })
})

describe('rounding at unit edges', () => {
  it('rounds the distance before choosing the unit', () => {
    expect(formatDistance(999.6)).toBe('1 km')
    expect(formatDistance(999.4)).toBe('999 m')
  })

  it('rounds the pace to whole seconds before formatting', () => {
    expect(formatPace(299.7, 1000)).toBe('5:00 /km')
  })
})
