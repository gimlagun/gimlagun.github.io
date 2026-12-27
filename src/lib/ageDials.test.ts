import { describe, expect, it } from 'vitest'
import { ageDials, balanceShare } from './ageDials'

const percent = (age: number | null) => {
  const { power, balance } = ageDials(age)
  return [power, balance].map((share) => Math.round(share * 100))
}

describe('ageDials', () => {
  it('has the shares of the criteria', () => {
    expect([30, 40, 50, 60, 65, 70, 90].map(percent)).toEqual([
      [50, 25],
      [50, 25],
      [67, 55],
      [83, 85],
      [92, 100],
      [100, 100],
      [100, 100],
    ])
    expect(percent(null)).toEqual(percent(40))
  })

  it('never falls, and never moves more than 4 points in a year', () => {
    for (let age = 10; age < 110; age += 1) {
      const before = ageDials(age)
      const after = ageDials(age + 1)
      for (const key of ['power', 'balance', 'balanceElsewhere'] as const) {
        const step = after[key] - before[key]
        expect(step, `${key} ${age}`).toBeGreaterThanOrEqual(0)
        expect(step, `${key} ${age}`).toBeLessThanOrEqual(0.0401)
      }
    }
  })

  it('makes jumps start lower, climb slower and land less', () => {
    const jumps = [40, 50, 60, 65, 70, 80].map((age) => {
      const { landings, sessionsPerJumpStep, firstJumpStep } = ageDials(age)
      return [Math.round(landings * 100), sessionsPerJumpStep, firstJumpStep]
    })
    expect(jumps).toEqual([
      [100, 4, 4],
      [92, 5, 3],
      [76, 6, 2],
      [68, 7, 1],
      [60, 8, 1],
      [60, 8, 1],
    ])
    for (let age = 10; age < 110; age += 1) {
      const [before, after] = [ageDials(age), ageDials(age + 1)]
      expect(before.firstJumpStep - after.firstJumpStep).toBeLessThanOrEqual(1)
      expect(after.sessionsPerJumpStep - before.sessionsPerJumpStep).toBeLessThanOrEqual(1)
    }
  })

  it('gives way to the answer', () => {
    expect(balanceShare(false, 90, true)).toBe(0)
    expect(balanceShare(true, 20, false)).toBe(1)
    expect(balanceShare(undefined, 20, false)).toBe(0)
    expect(balanceShare(undefined, 65, false)).toBe(1)
  })
})
