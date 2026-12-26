import { act, fireEvent, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useWakeLock } from './useWakeLock'

function createLock() {
  const target = new EventTarget()
  return Object.assign(target, {
    release: vi.fn(async () => {
      target.dispatchEvent(new Event('release'))
    }),
  })
}

const request = vi.fn(async () => createLock())
const flush = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms))

describe('useWakeLock', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    request.mockReset()
    request.mockImplementation(async () => createLock())
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
  })

  afterEach(() => {
    vi.useRealTimers()
    Reflect.deleteProperty(navigator, 'wakeLock')
  })

  it('asks once while it holds the lock and releases it when inactive', async () => {
    const lock = createLock()
    request.mockResolvedValueOnce(lock)
    const { rerender } = renderHook(({ active }) => useWakeLock(active), {
      initialProps: { active: true },
    })
    await flush(60_000)
    fireEvent.click(document.body)
    expect(request).toHaveBeenCalledTimes(1)

    rerender({ active: false })
    await flush(60_000)
    expect(lock.release).toHaveBeenCalledTimes(1)
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('asks again on the next tap after a denial', async () => {
    request.mockRejectedValueOnce(new Error('denied'))
    renderHook(() => useWakeLock(true))
    await flush()
    fireEvent.click(document.body)
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('takes the lock again without a tap when the system drops it', async () => {
    const lock = createLock()
    request.mockResolvedValueOnce(lock)
    renderHook(() => useWakeLock(true))
    await flush()
    lock.dispatchEvent(new Event('release'))
    await flush(10_000)
    expect(request).toHaveBeenCalledTimes(2)
  })
})
