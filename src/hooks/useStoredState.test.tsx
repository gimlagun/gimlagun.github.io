import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { readJson } from '../lib/storage'
import { useStoredState } from './useStoredState'

afterEach(() => {
  window.localStorage.clear()
})

describe('useStoredState', () => {
  it('hydrates from storage and writes updates back', () => {
    window.localStorage.setItem('gimlagun:counter', '3')

    const { result } = renderHook(() => useStoredState('counter', 0))
    expect(result.current[0]).toBe(3)

    act(() => result.current[1](4))

    expect(result.current[0]).toBe(4)
    expect(readJson('counter', 0)).toBe(4)
  })
})
