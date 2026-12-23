// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { virtualRange } from './virtualList'

const base = { count: 1000, rowHeight: 50, viewportHeight: 500, overscan: 2 }

describe('virtualRange', () => {
  it('covers the viewport plus overscan at the top', () => {
    expect(virtualRange({ ...base, scrollTop: 0 })).toEqual({ start: 0, end: 13 })
  })

  it('follows the scroll position', () => {
    expect(virtualRange({ ...base, scrollTop: 5000 })).toEqual({ start: 98, end: 113 })
  })

  it('clamps to the end of the list', () => {
    expect(virtualRange({ ...base, scrollTop: 50000 })).toEqual({ start: 997, end: 1000 })
  })

  it('handles an empty list and unusable row heights', () => {
    expect(virtualRange({ ...base, count: 0, scrollTop: 0 })).toEqual({ start: 0, end: 0 })
    expect(virtualRange({ ...base, rowHeight: 0, scrollTop: 0 })).toEqual({ start: 0, end: 1000 })
  })
})
