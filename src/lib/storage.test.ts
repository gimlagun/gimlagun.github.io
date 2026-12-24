import { afterEach, describe, expect, it, vi } from 'vitest'
import { readJson, removeStored, subscribeStorageWrites, writeJson } from './storage'

afterEach(() => {
  window.localStorage.clear()
})

describe('storage', () => {
  it('round-trips a value under the gimlagun namespace', () => {
    writeJson('settings', { theme: 'dark' })

    expect(window.localStorage.getItem('gimlagun:settings')).toBe('{"theme":"dark"}')
    expect(readJson('settings', {})).toEqual({ theme: 'dark' })
  })

  it('returns the fallback for missing or invalid data', () => {
    expect(readJson('missing', 42)).toBe(42)

    window.localStorage.setItem('gimlagun:broken', '{not json')
    expect(readJson('broken', 42)).toBe(42)
  })

  it('reports whether the value was stored', () => {
    expect(writeJson('ok', 1)).toBe(true)

    const setItem = vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    try {
      expect(writeJson('full', 1)).toBe(false)
    } finally {
      setItem.mockRestore()
    }
  })

  it('removes a stored value', () => {
    writeJson('temp', true)
    removeStored('temp')

    expect(readJson('temp', false)).toBe(false)
  })
})

describe('subscribeStorageWrites', () => {
  it('reports the key of a successful write or removal, until unsubscribed', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeStorageWrites(listener)

    writeJson('plans', [])
    removeStored('plans')
    expect(listener.mock.calls).toEqual([['plans'], ['plans']])

    unsubscribe()
    writeJson('plans', [])
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('stays silent when the write fails', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeStorageWrites(listener)
    const setItem = vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    try {
      writeJson('plans', [])
      expect(listener).not.toHaveBeenCalled()
    } finally {
      setItem.mockRestore()
      unsubscribe()
    }
  })
})
