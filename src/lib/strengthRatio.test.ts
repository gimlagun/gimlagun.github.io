// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { strengthRatio } from './strengthRatio'

const lift = (key: string, bestOneRepMaxKg: number | null = 100, assisted = false) => ({
  key,
  bestOneRepMaxKg,
  assisted,
})

describe('strengthRatio', () => {
  it('divides a barbell lift by the body weight', () => {
    expect(strengthRatio(lift('bench-press'), 80)).toBe(1.25)
  })

  it('needs a body weight and an estimated max', () => {
    expect(strengthRatio(lift('bench-press'), null)).toBeNull()
    expect(strengthRatio(lift('bench-press', null), 80)).toBeNull()
  })

  it('leaves out loads that do not compare', () => {
    expect(strengthRatio(lift('pull-up'), 80)).toBeNull()
    expect(strengthRatio(lift('lat-pulldown'), 80)).toBeNull()
    expect(strengthRatio(lift('bench-press', 100, true), 80)).toBeNull()
    expect(strengthRatio(lift('my own lift'), 80)).toBeNull()
  })
})
