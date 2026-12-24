import { describe, expect, it, vi } from 'vitest'
import { notifyDataReplaced, subscribeDataReplaced } from './dataEvents'

describe('dataEvents', () => {
  it('calls listeners until they unsubscribe', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeDataReplaced(listener)

    notifyDataReplaced()
    unsubscribe()
    notifyDataReplaced()

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('reacts to another tab changing the data, and leaves no window listener behind', () => {
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')
    const listener = vi.fn()
    const unsubscribe = subscribeDataReplaced(listener)

    window.dispatchEvent(new StorageEvent('storage', { key: 'gimlagun:plans' }))
    window.dispatchEvent(new StorageEvent('storage', { key: null }))
    window.dispatchEvent(new StorageEvent('storage', { key: 'gimlagun:theme' }))
    expect(listener).toHaveBeenCalledTimes(2)

    unsubscribe()
    window.dispatchEvent(new StorageEvent('storage', { key: 'gimlagun:plans' }))

    expect(listener).toHaveBeenCalledTimes(2)
    expect(remove.mock.calls.filter(([type]) => type === 'storage')).toHaveLength(
      add.mock.calls.filter(([type]) => type === 'storage').length,
    )
    add.mockRestore()
    remove.mockRestore()
  })
})
