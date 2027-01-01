import { afterEach, describe, expect, it, vi } from 'vitest'
import { forceUpdate } from './appUpdate'

function stubBrowser() {
  const unregister = vi.fn().mockResolvedValue(true)
  const deleteCache = vi.fn().mockResolvedValue(true)
  const reload = vi.fn()
  vi.stubGlobal('navigator', {
    serviceWorker: { getRegistrations: vi.fn().mockResolvedValue([{ unregister }]) },
  })
  vi.stubGlobal('caches', {
    keys: vi.fn().mockResolvedValue(['precache', 'gimlagun-voice']),
    delete: deleteCache,
  })
  vi.stubGlobal('location', { reload })
  return { unregister, deleteCache, reload }
}

describe('forceUpdate', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('drops the service worker and caches, then reloads', async () => {
    const { unregister, deleteCache, reload } = stubBrowser()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }))

    await forceUpdate()

    expect(unregister).toHaveBeenCalled()
    expect(deleteCache).toHaveBeenCalledWith('precache')
    expect(deleteCache).not.toHaveBeenCalledWith('gimlagun-voice')
    expect(reload).toHaveBeenCalled()
  })

  it.each([
    ['offline', vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))],
    ['a server error', vi.fn().mockResolvedValue({ ok: false, status: 503 })],
  ])('keeps the installed app on %s', async (_, fetch) => {
    const { unregister, deleteCache, reload } = stubBrowser()
    vi.stubGlobal('fetch', fetch)

    await expect(forceUpdate()).rejects.toThrow()

    expect(unregister).not.toHaveBeenCalled()
    expect(deleteCache).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
  })
})
