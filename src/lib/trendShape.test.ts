import { describe, expect, it } from 'vitest'
import { trendShape } from './trendShape'

const at = (day: number) => `2026-01-0${day}T00:00:00.000Z`

describe('trendShape', () => {
  it('spaces points by date and uses the whole height for a large change', () => {
    const { points } = trendShape([
      { at: at(1), value: 10 },
      { at: at(2), value: 20 },
      { at: at(5), value: 15 },
    ])
    expect(points).toEqual([
      { x: 0, y: 1 },
      { x: 0.25, y: 0 },
      { x: 1, y: 0.5 },
    ])
  })

  it('keeps a small change small', () => {
    const { minY, maxY } = trendShape([
      { at: at(1), value: 99 },
      { at: at(2), value: 100 },
    ])
    expect(minY - maxY).toBeCloseTo(0.05)
  })
})
