import { describe, expect, it } from 'vitest'
import {
  DEFAULT_READY_SECONDS,
  readReadySeconds,
  readySecondsOptions,
  routineReadySeconds,
  setReadySeconds,
} from './readySeconds'
import { writeJson } from './storage'

describe('the time to get into position', () => {
  it('is 10 s until it is set, and offers off and a few lengths', () => {
    expect(DEFAULT_READY_SECONDS).toBe(10)
    expect(readySecondsOptions).toEqual([0, 5, 10, 15, 20, 30])
    expect(readReadySeconds()).toBe(10)
  })

  it('is kept, 0 included', () => {
    setReadySeconds(20)
    expect(readReadySeconds()).toBe(20)
    setReadySeconds(0)
    expect(readReadySeconds()).toBe(0)
  })

  it('reads anything invalid as the default', () => {
    for (const stored of ['x', -1, 500, null, NaN, [5]]) {
      writeJson('ready-seconds', stored)
      expect(readReadySeconds()).toBe(10)
    }
  })

  it('is the routine own value when it has one, otherwise the setting', () => {
    setReadySeconds(15)
    expect(routineReadySeconds({})).toBe(15)
    expect(routineReadySeconds({ readySeconds: null })).toBe(15)
    expect(routineReadySeconds({ readySeconds: 0 })).toBe(0)
    expect(routineReadySeconds({ readySeconds: 5 })).toBe(5)
  })
})
