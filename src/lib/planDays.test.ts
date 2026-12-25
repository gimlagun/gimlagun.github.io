// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { defaultWeekdays, mapRotation, moveDay } from './planDays'

describe('defaultWeekdays', () => {
  it('spreads the days out', () => {
    expect(defaultWeekdays(1)).toEqual([3])
    expect(defaultWeekdays(2)).toEqual([1, 4])
    expect(defaultWeekdays(3)).toEqual([1, 3, 5])
    expect(defaultWeekdays(4)).toEqual([1, 2, 4, 5])
  })

  it('clamps the count to a real week', () => {
    expect(defaultWeekdays(0)).toEqual(defaultWeekdays(1))
    expect(defaultWeekdays(9)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })
})

describe('mapRotation', () => {
  it('assigns the rotation in order and repeats it', () => {
    expect(mapRotation(['a', 'b'], [1, 3, 5]).map((entry) => entry.item)).toEqual(['a', 'b', 'a'])
  })

  it('sorts weekdays and ignores duplicates', () => {
    expect(mapRotation(['a', 'b'], [5, 1, 5])).toEqual([
      { weekday: 1, item: 'a' },
      { weekday: 5, item: 'b' },
    ])
  })

  it('does not put the same entry on consecutive days', () => {
    const mapped = mapRotation(['a', 'a', 'b'], [1, 2, 3])

    expect(mapped.map((entry) => entry.item)).toEqual(['a', 'b', 'a'])
  })

  it('keeps the same entry when the rotation has one item', () => {
    expect(mapRotation(['a'], [1, 2]).map((entry) => entry.item)).toEqual(['a', 'a'])
  })

  it('returns nothing for an empty rotation', () => {
    expect(mapRotation([], [1, 2])).toEqual([])
  })
  it('avoids the same entry on Sunday and the next Monday by starting after a gap', () => {
    expect(mapRotation(['a', 'b'], [1, 6, 7])).toEqual([
      { weekday: 1, item: 'a' },
      { weekday: 6, item: 'a' },
      { weekday: 7, item: 'b' },
    ])
  })

  it('gives Sunday another entry when all seven days are picked', () => {
    const mapped = mapRotation(['a', 'b', 'c'], [1, 2, 3, 4, 5, 6, 7])

    expect(mapped.find((entry) => entry.weekday === 7)?.item).not.toBe(mapped[0]?.item)
    for (let index = 1; index < mapped.length; index += 1) {
      expect(mapped[index]?.item).not.toBe(mapped[index - 1]?.item)
    }
  })

  it("keeps today's result when the weekend repeat cannot be avoided", () => {
    expect(mapRotation(['a', 'b'], [1, 2, 3, 4, 5, 6, 7]).map((entry) => entry.item)).toEqual([
      'a',
      'b',
      'a',
      'b',
      'a',
      'b',
      'a',
    ])
  })
})

describe('moveDay', () => {
  const days = [
    { weekday: 1, routineId: 'a' },
    { weekday: 3, routineId: 'b' },
  ]

  it('moves a routine to a rest day and leaves the old day out', () => {
    expect(moveDay(days, 1, 2)).toEqual([
      { weekday: 2, routineId: 'a' },
      { weekday: 3, routineId: 'b' },
    ])
  })

  it('trades places with a routine already there', () => {
    expect(moveDay(days, 1, 3)).toEqual([
      { weekday: 1, routineId: 'b' },
      { weekday: 3, routineId: 'a' },
    ])
  })

  it('sorts by weekday and does not mutate the input', () => {
    const copy = JSON.parse(JSON.stringify(days))
    expect(moveDay(days, 1, 7).map((day) => day.weekday)).toEqual([3, 7])
    expect(days).toEqual(copy)
  })

  it('returns the same array when nothing changes', () => {
    expect(moveDay(days, 1, 1)).toBe(days)
    expect(moveDay(days, 2, 5)).toBe(days)
    const same = [
      { weekday: 1, routineId: 'a' },
      { weekday: 2, routineId: 'a' },
    ]
    expect(moveDay(same, 1, 2)).toBe(same)
  })
})
